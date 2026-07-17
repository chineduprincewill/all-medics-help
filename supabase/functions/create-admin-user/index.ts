import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey, x-application-name",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function safeMsg(err: unknown): string {
  if (err instanceof Error) {
    const m = err.message?.trim();
    return m && m !== "{}" && m !== "null" ? m : "Auth service returned an unexpected error";
  }
  if (typeof err === "string") {
    return err && err !== "{}" ? err : "Auth service returned an unexpected error";
  }
  const s = JSON.stringify(err ?? "");
  return s && s !== "{}" && s !== '""' ? s : "Auth service returned an unexpected error";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const supabaseUrl  = Deno.env.get("SUPABASE_URL")              ?? "";
  const serviceKey   = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const anonKey      = Deno.env.get("SUPABASE_ANON_KEY")         ?? "";

  try {
    /* ── 1. Verify caller JWT ──────────────────────────────────── */
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return json({ error: "Missing or malformed Authorization header" }, 401);
    }

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth:   { autoRefreshToken: false, persistSession: false },
    });

    const { data: { user }, error: authErr } = await callerClient.auth.getUser();
    if (authErr || !user) {
      return json({ error: "Unauthorized: " + (authErr?.message ?? "no user") }, 401);
    }

    /* ── 2. Verify caller is an active admin ───────────────────── */
    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: callerRow, error: lookupErr } = await adminClient
      .from("admin_users")
      .select("role, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (lookupErr) {
      return json({ error: "Admin lookup failed: " + lookupErr.message }, 500);
    }
    if (!callerRow?.is_active) {
      return json({ error: "Your admin account is inactive or does not exist" }, 403);
    }

    /* ── 3. Parse + validate request body ──────────────────────── */
    let body: Record<string, unknown>;
    try { body = await req.json(); }
    catch { return json({ error: "Invalid JSON in request body" }, 400); }

    const { email, password, role } = body as {
      email?: string; password?: string; role?: string;
    };

    if (!email || !password || !role) {
      return json({ error: "email, password, and role are all required" }, 400);
    }

    const allowedRoles = ["super_admin","platform_admin","compliance_officer","moderator","analyst"];
    if (!allowedRoles.includes(role as string)) {
      return json({ error: `role must be one of: ${allowedRoles.join(", ")}` }, 400);
    }

    if (role === "super_admin" && callerRow.role !== "super_admin") {
      return json({ error: "Only super admins can create another super admin" }, 403);
    }

    if ((password as string).length < 8) {
      return json({ error: "Password must be at least 8 characters" }, 400);
    }

    /* ── 4. Create the Supabase Auth user ─────────────────────── */
    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email:          email as string,
      password:       password as string,
      email_confirm:  true,
    });

    if (createErr) {
      return json({ error: safeMsg(createErr) }, 400);
    }
    if (!created?.user?.id) {
      return json({ error: "Auth user created but no ID was returned" }, 500);
    }

    /* ── 5. Return new user ID — frontend RPC does the rest ───── */
    return json({ success: true, userId: created.user.id });

  } catch (err) {
    console.error("[create-admin-user] unhandled error:", err);
    return json({ error: safeMsg(err) }, 500);
  }
});
