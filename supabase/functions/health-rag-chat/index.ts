import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, x-application-name",
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(v: any) {
  if (v == null || v === "") return null;
  return String(v);
}

function fmtDate(d: string | null | undefined) {
  if (!d) return null;
  return d.split("T")[0];
}

function num(v: any) {
  const n = Number(v);
  return isNaN(n) ? null : n;
}

// ── Build a rich plain-text health context from the patient's records ─────────

function buildHealthContext(data: any): string {
  const lines: string[] = [];

  // ── Profile ────────────────────────────────────────────────────────────────
  const p = data.profile;
  if (p) {
    lines.push("=== PATIENT PROFILE ===");
    if (p.full_name || p.first_name) lines.push(`Name: ${p.full_name || p.first_name}`);
    if (p.date_of_birth) {
      const dob = new Date(p.date_of_birth);
      const age = Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000));
      lines.push(`Date of birth: ${fmtDate(p.date_of_birth)} (age ~${age})`);
    }
    if (p.gender) lines.push(`Gender: ${p.gender}`);
    lines.push("");
  }

  // ── Vitals ─────────────────────────────────────────────────────────────────
  const vitals: any[] = data.vitals || [];
  if (vitals.length > 0) {
    lines.push("=== VITAL SIGNS (recent 10) ===");
    vitals.slice(0, 10).forEach((v: any) => {
      const parts: string[] = [`[${fmtDate(v.recorded_at) ?? "?"}]`];
      if (v.systolic_bp && v.diastolic_bp) parts.push(`BP ${v.systolic_bp}/${v.diastolic_bp} mmHg`);
      if (v.heart_rate) parts.push(`HR ${v.heart_rate} bpm`);
      if (v.temperature) parts.push(`Temp ${v.temperature}°C`);
      if (v.oxygen_saturation) parts.push(`SpO2 ${v.oxygen_saturation}%`);
      if (v.respiratory_rate) parts.push(`RR ${v.respiratory_rate}/min`);
      if (v.weight) parts.push(`Wt ${v.weight} kg`);
      if (v.height) parts.push(`Ht ${v.height} cm`);
      if (v.blood_glucose) parts.push(`Glucose ${v.blood_glucose} mg/dL`);
      if (v.notes) parts.push(`Notes: ${v.notes}`);
      lines.push(parts.join(" | "));
    });
    lines.push("");
  }

  // ── Symptoms ───────────────────────────────────────────────────────────────
  const symptoms: any[] = data.symptoms || [];
  if (symptoms.length > 0) {
    lines.push("=== SYMPTOMS ===");
    symptoms.forEach((s: any) => {
      const resolved = s.is_resolved ? "[RESOLVED]" : "[ACTIVE]";
      const parts = [
        resolved,
        s.symptom_name,
        s.body_part ? `(${s.body_part})` : "",
        s.severity ? `severity ${s.severity}/10` : "",
        s.onset_date ? `onset ${fmtDate(s.onset_date)}` : "",
        s.description ? `— ${s.description}` : "",
      ].filter(Boolean);
      lines.push(parts.join(" "));
    });
    lines.push("");
  }

  // ── Medications ────────────────────────────────────────────────────────────
  const meds: any[] = data.medications || [];
  if (meds.length > 0) {
    lines.push("=== ACTIVE MEDICATIONS ===");
    meds.forEach((m: any) => {
      const parts = [
        m.name,
        m.dosage ? `${m.dosage}` : "",
        m.frequency ? `${m.frequency}` : "",
        m.route ? `(${m.route})` : "",
        m.purpose ? `— for ${m.purpose}` : "",
        m.start_date ? `since ${fmtDate(m.start_date)}` : "",
        m.instructions ? `| Instructions: ${m.instructions}` : "",
      ].filter(Boolean);
      lines.push(parts.join(" "));
    });
    lines.push("");
  }

  // ── Allergies ──────────────────────────────────────────────────────────────
  const allergies: any[] = data.allergies || [];
  if (allergies.length > 0) {
    lines.push("=== ALLERGIES ===");
    allergies.forEach((a: any) => {
      const parts = [
        a.allergen,
        a.category ? `[${a.category}]` : "",
        a.severity ? `severity: ${a.severity}` : "",
        a.reaction ? `reaction: ${a.reaction}` : "",
      ].filter(Boolean);
      lines.push(parts.join(" "));
    });
    lines.push("");
  }

  // ── Lab results ────────────────────────────────────────────────────────────
  const labs: any[] = data.labs || [];
  if (labs.length > 0) {
    lines.push("=== LAB RESULTS (recent 20) ===");
    labs.slice(0, 20).forEach((l: any) => {
      const result = [l.result_value, l.result_unit].filter(Boolean).join(" ") || l.result_text || "";
      const parts = [
        `[${fmtDate(l.test_date) ?? "?"}]`,
        l.test_name,
        result ? `= ${result}` : "",
        l.reference_range ? `(ref: ${l.reference_range})` : "",
        l.status ? `[${l.status}]` : "",
        l.notes ? `— ${l.notes}` : "",
      ].filter(Boolean);
      lines.push(parts.join(" "));
    });
    lines.push("");
  }

  // ── Immunizations ──────────────────────────────────────────────────────────
  const imms: any[] = data.immunizations || [];
  if (imms.length > 0) {
    lines.push("=== IMMUNIZATIONS ===");
    imms.forEach((i: any) => {
      const parts = [
        i.vaccine_name,
        i.date_administered ? `given ${fmtDate(i.date_administered)}` : "",
        i.next_dose_date ? `next dose ${fmtDate(i.next_dose_date)}` : "",
        i.administered_by ? `by ${i.administered_by}` : "",
        i.notes ? `— ${i.notes}` : "",
      ].filter(Boolean);
      lines.push(parts.join(" "));
    });
    lines.push("");
  }

  // ── Health goals ───────────────────────────────────────────────────────────
  const goals: any[] = data.goals || [];
  if (goals.length > 0) {
    lines.push("=== HEALTH GOALS ===");
    goals.forEach((g: any) => {
      const parts = [
        `[${(g.status || "pending").toUpperCase()}]`,
        g.title || g.goal_type,
        g.description ? `— ${g.description}` : "",
        g.target_value ? `target: ${g.target_value} ${g.unit || ""}` : "",
        g.target_date ? `by ${fmtDate(g.target_date)}` : "",
      ].filter(Boolean);
      lines.push(parts.join(" "));
    });
    lines.push("");
  }

  // ── Care plans ─────────────────────────────────────────────────────────────
  const plans: any[] = data.carePlans || [];
  if (plans.length > 0) {
    lines.push("=== CARE PLANS ===");
    plans.forEach((c: any) => {
      const parts = [
        `[${(c.status || "").toUpperCase()}]`,
        c.title,
        c.description ? `— ${c.description}` : "",
        c.start_date ? `from ${fmtDate(c.start_date)}` : "",
        c.end_date ? `to ${fmtDate(c.end_date)}` : "",
      ].filter(Boolean);
      lines.push(parts.join(" "));
    });
    lines.push("");
  }

  // ── Clinical workflows (visits) ────────────────────────────────────────────
  const workflows: any[] = data.workflows || [];
  if (workflows.length > 0) {
    lines.push("=== CLINICAL VISITS (recent 10) ===");
    workflows.slice(0, 10).forEach((w: any) => {
      const parts = [
        `[${fmtDate(w.created_at) ?? "?"}]`,
        w.visit_type ? `Type: ${w.visit_type}` : "",
        `Status: ${w.status || "unknown"}`,
        w.chief_complaint ? `Chief complaint: ${w.chief_complaint}` : "",
        w.diagnosis ? `Diagnosis: ${w.diagnosis}` : "",
        w.treatment_plan ? `Treatment: ${w.treatment_plan}` : "",
      ].filter(Boolean);
      lines.push(parts.join(" | "));
    });
    lines.push("");
  }

  // ── Food logs summary ──────────────────────────────────────────────────────
  const foodLogs: any[] = data.foodLogs || [];
  if (foodLogs.length > 0) {
    const kcalTotal = foodLogs.reduce((s: number, l: any) => s + (num(l.energy_kcal) ?? 0), 0);
    const days = new Set(foodLogs.map((l: any) => (l.consumed_at || "").split("T")[0])).size;
    const avgKcal = days > 0 ? Math.round(kcalTotal / days) : 0;
    lines.push("=== NUTRITION (last 30 days) ===");
    lines.push(`${foodLogs.length} food log entries across ${days} day(s)`);
    if (avgKcal > 0) lines.push(`Average daily energy intake: ~${avgKcal} kcal`);
    const recent5 = foodLogs.slice(0, 5).map((l: any) => l.food_name || l.food_id || "unknown").join(", ");
    if (recent5) lines.push(`Recent foods: ${recent5}`);
    lines.push("");
  }

  // ── Health notes ───────────────────────────────────────────────────────────
  const notes: any[] = data.notes || [];
  if (notes.length > 0) {
    lines.push("=== HEALTH NOTES (recent 5) ===");
    notes.slice(0, 5).forEach((n: any) => {
      lines.push(`[${fmtDate(n.created_at) ?? "?"}] ${n.title || "(no title)"}: ${(n.content || "").slice(0, 200)}`);
    });
    lines.push("");
  }

  return lines.join("\n");
}

// ── Edge function handler ─────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      return new Response(
        JSON.stringify({
          error: "no_api_key",
          message:
            "An OpenAI API key is required for the health chatbot. Please ask your administrator to add OPENAI_API_KEY to the Supabase Edge Function secrets.",
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const body = await req.json();
    const { message, healthContext, conversationHistory } = body as {
      message: string;
      healthContext: any;
      conversationHistory: Array<{ role: "user" | "assistant"; content: string }>;
    };

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "invalid_request", message: "Message is required." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const contextText = buildHealthContext(healthContext || {});

    const systemPrompt = `You are a knowledgeable and empathetic personal health assistant. You have access to the patient's complete health records, summarised below. Use this context to give personalised, grounded answers.

RULES:
- Always ground your answers in the patient's actual records when relevant.
- Cite specific data points (e.g. "Your average blood pressure of 138/88 mmHg from your records suggests...").
- Be clear when something is NOT in the records ("I don't see any lab results for X in your records...").
- Never fabricate data that isn't present. If you don't know, say so.
- You are for informational purposes only. Always recommend the patient consult a qualified healthcare provider for diagnosis or treatment decisions.
- Be concise yet thorough. Use plain language. Avoid unnecessary jargon.
- When discussing risks, be honest but compassionate.
- Format responses clearly using short paragraphs. Use bullet points for lists.

PATIENT HEALTH RECORDS:
${contextText || "No health data is currently available for this patient."}`;

    // Trim conversation history to last 8 turns to stay within context limits
    const trimmedHistory = (conversationHistory || []).slice(-8);

    const messages = [
      { role: "system", content: systemPrompt },
      ...trimmedHistory,
      { role: "user", content: message.trim() },
    ];

    const openAIRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.4,
        max_tokens: 1024,
      }),
    });

    if (!openAIRes.ok) {
      const errBody = await openAIRes.text();
      console.error("OpenAI error:", openAIRes.status, errBody);
      return new Response(
        JSON.stringify({
          error: "openai_error",
          message: `AI service returned an error (${openAIRes.status}). Please try again.`,
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const aiData = await openAIRes.json();
    const reply = aiData.choices?.[0]?.message?.content;

    if (!reply) {
      return new Response(
        JSON.stringify({ error: "empty_response", message: "The AI returned an empty response. Please try again." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ reply }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    console.error("health-rag-chat error:", err);
    return new Response(
      JSON.stringify({ error: "internal_error", message: err?.message || "An unexpected error occurred." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
