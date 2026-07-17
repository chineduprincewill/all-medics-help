import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Application-Name",
};

// Fallback STUN-only config — works for same-network calls but not across NAT.
// Configure METERED_SECRET_KEY + METERED_APP_NAME secrets to enable TURN.
const STUN_ONLY: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:stun3.l.google.com:19302" },
  { urls: "stun:stun4.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
];

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const meteredKey = Deno.env.get("METERED_SECRET_KEY");
  const meteredApp = Deno.env.get("METERED_APP_NAME");

  if (meteredKey && meteredApp) {
    try {
      const res = await fetch(
        `https://${meteredApp}.metered.live/api/v1/turn/credentials?apiKey=${meteredKey}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const iceServers: RTCIceServer[] = await res.json();
        console.log("[get-ice-servers] Returning Metered.ca TURN config:", iceServers.length, "servers");
        return new Response(
          JSON.stringify({ iceServers, source: "metered" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      console.error("[get-ice-servers] Metered API returned", res.status);
    } catch (err) {
      console.error("[get-ice-servers] Metered API fetch failed:", err);
    }
  } else {
    console.warn("[get-ice-servers] METERED_SECRET_KEY / METERED_APP_NAME not configured — returning STUN only");
  }

  return new Response(
    JSON.stringify({ iceServers: STUN_ONLY, source: "stun-fallback" }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
