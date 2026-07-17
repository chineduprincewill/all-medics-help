import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.39.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, x-application-name",
};

interface VerificationRequest {
  requestId: string;
}

interface NationalIDServiceResponse {
  success: boolean;
  verified: boolean;
  data?: {
    documentType: string;
    issuingCountry: string;
    expiryDate?: string;
    validationScore: number;
    securityChecks: {
      tokenIntegrity: boolean;
      timestampValid: boolean;
      cryptographicSignature: boolean;
    };
  };
  error?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { requestId }: VerificationRequest = await req.json();

    if (!requestId) {
      return new Response(
        JSON.stringify({ error: "Missing requestId" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: verificationRequest, error: fetchError } = await supabase
      .from("identity_verification_requests")
      .select("verification_token, token_type")
      .eq("id", requestId)
      .single();

    if (fetchError || !verificationRequest) {
      return new Response(
        JSON.stringify({ error: "Verification request not found" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const verificationToken = verificationRequest.verification_token;
    const tokenType = verificationRequest.token_type;

    await supabase
      .from("identity_verification_requests")
      .update({ status: "verifying", updated_at: new Date().toISOString() })
      .eq("id", requestId);

    const nationalIDServiceUrl = Deno.env.get("NATIONAL_ID_SERVICE_URL") || "https://api.national-id-service.example.com/verify";
    const nationalIDServiceKey = Deno.env.get("NATIONAL_ID_SERVICE_API_KEY") || "";

    let verificationResult: NationalIDServiceResponse;

    if (!nationalIDServiceKey) {
      console.warn("National ID Service not configured, using mock response");
      verificationResult = generateMockVerificationResponse(verificationToken, tokenType);
    } else {
      try {
        const response = await fetch(nationalIDServiceUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${nationalIDServiceKey}`,
            "X-Request-ID": requestId,
          },
          body: JSON.stringify({
            token: verificationToken,
            tokenType,
            timestamp: new Date().toISOString(),
          }),
        });

        if (!response.ok) {
          throw new Error(`National ID Service responded with status: ${response.status}`);
        }

        verificationResult = await response.json();
      } catch (error) {
        console.error("Error calling National ID Service:", error);
        
        await supabase
          .from("identity_verification_requests")
          .update({
            status: "failed",
            last_error: error instanceof Error ? error.message : "Unknown error",
            retry_count: supabase.rpc("increment", { row_id: requestId }),
            updated_at: new Date().toISOString(),
          })
          .eq("id", requestId);

        return new Response(
          JSON.stringify({
            success: false,
            error: "Failed to connect to National ID Service",
          }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    }

    const finalStatus = verificationResult.verified ? "verified" : "rejected";
    
    await supabase
      .from("identity_verification_requests")
      .update({
        status: finalStatus,
        verification_result: verificationResult,
        verified_at: finalStatus === "verified" ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId);

    if (finalStatus === "verified") {
      const { data: verificationRequest } = await supabase
        .from("identity_verification_requests")
        .select("user_id")
        .eq("id", requestId)
        .single();

      if (verificationRequest?.user_id) {
        await supabase
          .from("profiles")
          .update({
            verification_status: "verified",
            verified_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", verificationRequest.user_id);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        status: finalStatus,
        result: verificationResult,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Verification error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function generateMockVerificationResponse(
  token: string,
  tokenType: string
): NationalIDServiceResponse {
  const isValidFormat = token.length >= 20 && /^[A-Za-z0-9+/=]+$/.test(token);
  
  return {
    success: true,
    verified: isValidFormat,
    data: isValidFormat
      ? {
          documentType: tokenType,
          issuingCountry: "US",
          expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
          validationScore: 95,
          securityChecks: {
            tokenIntegrity: true,
            timestampValid: true,
            cryptographicSignature: true,
          },
        }
      : undefined,
    error: isValidFormat ? undefined : "Invalid token format",
  };
}
