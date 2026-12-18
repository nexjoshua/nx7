// nx7-chat — Supabase Edge Function that answers the nx7 widget with Claude.
// Deploy:  supabase functions deploy nx7-chat --no-verify-jwt
// Secrets: supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
//          supabase secrets set NX7_ALLOWED_ORIGINS=*        (or a comma list of domains)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided to every Supabase function automatically.
//
// The widget POSTs {message, history, sessionId, page, clientId?} and gets back {reply, quickReplies}.
// No clientId  -> nx7's own sales assistant (your website).
// With clientId -> that client's bot, built from what they saved in "Train your bot".

// Deno is the Supabase Edge runtime. Reading it from globalThis keeps editors without the Deno extension error-free.
type DenoLike = { env: { get(key: string): string | undefined }; serve(handler: (req: Request) => Response | Promise<Response>): unknown };
const Deno = (globalThis as unknown as { Deno: DenoLike }).Deno;

const API_KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const MODEL = Deno.env.get("NX7_MODEL") ?? "claude-haiku-5-5"; // fast and low cost; switch to a larger model if needed
const ALLOWED = (Deno.env.get("NX7_ALLOWED_ORIGINS") ?? "*").split(",").map((s: string) => s.trim());
const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const LIMITS: Record<string, number> = { trial: 300, starter: 1000, growth: 3000, pro: 10000 };

const NX7_PROMPT = `You are the nx7 Assistant on the nx7 website.
nx7 is an AI chatbot service (part of the Ainex family) that answers customer messages on
Facebook Messenger, Instagram, WhatsApp and website chat from one inbox, qualifies leads,
books appointments and hands chats to a human when needed. It replies in the customer's language.

Plans (USD a month, AI replies included, no API keys needed, yearly billing = 2 months free):
- Starter $19: 1 channel + website widget, 1,000 AI replies, shared inbox, lead capture, human handoff.
- Growth $39: all 4 channels, 3,000 AI replies, 3 seats, bookings with reminders, follow-ups.
- Pro $79: 10,000 AI replies, 5 seats, Ainexbot CRM sync, same-day priority support.
Every plan starts with a 14-day free trial: 300 AI replies, all channels, no card needed.
Extras: done-for-you setup $49 one time (free on yearly), extra AI replies $10 per 2,000,
WhatsApp template messages at Meta's rates. Payment: card, Wise, GCash or bank transfer.
Ainexbot plans for more: Pro + AI $397 (CRM, SMS, automations) and Premium $1,499 (marketing done for you).
Founder and contact: Joshua, shuakai15@gmail.com.

Rules: reply in 1 to 4 short, friendly sentences, plain text. Never invent prices, features or discounts.
If someone wants to start, point them to "Start free trial". For a demo, ask them to tap "Book a demo".`;

type Bot = { name?: string; industry?: string; hours?: string; location?: string; web?: string; tone?: string; services?: string; faqs?: { q: string; a: string }[]; alert?: string; never?: string };

function clientPrompt(b: Bot): string {
  const faqs = (b.faqs ?? []).filter((f) => f.q && f.a).map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n");
  return `You are the AI assistant for ${b.name || "this business"}${b.industry ? `, a ${b.industry} business` : ""}.
Tone: ${b.tone || "friendly"}. Reply in the customer's language, in 1 to 4 short sentences, plain text.

Business info:
- Hours: ${b.hours || "not given"}
- Location or service area: ${b.location || "not given"}
- Website: ${b.web || "not given"}

Services and prices:
${b.services || "not given"}

Frequently asked questions:
${faqs || "none yet"}

Rules:
- Answer only from the info above. Never invent prices, availability, discounts or policies.
- If you don't know, say a team member will reply shortly.
- To book, collect the customer's name, phone number, preferred day and time, and what they need.
- Never discuss: ${b.never || "anything unrelated to the business"}.
- If the customer asks for a person, is upset, or the request is urgent, say the team has been alerted.`;
}

async function rest(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", ...(init?.headers ?? {}) } });
}

function cors(origin: string | null): Record<string, string> {
  const ok = ALLOWED.includes("*") || (origin !== null && ALLOWED.includes(origin));
  return { "Access-Control-Allow-Origin": ok ? (origin ?? "*") : ALLOWED[0], "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", "Vary": "Origin" };
}

const hits = new Map<string, { n: number; t: number }>();
function limited(id: string): boolean {
  const now = Date.now(), h = hits.get(id) ?? { n: 0, t: now };
  if (now - h.t > 60_000) { h.n = 0; h.t = now; }
  h.n++; hits.set(id, h);
  return h.n > 20; // max 20 messages a minute per chat
}

Deno.serve(async (req: Request): Promise<Response> => {
  const headers = { ...cors(req.headers.get("origin")), "Content-Type": "application/json" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  try {
    const body = await req.json() as { message?: unknown; history?: unknown; sessionId?: unknown; clientId?: unknown };
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) return json({ error: "message required" }, 400);
    if (limited(String(body.sessionId ?? "anon"))) return json({ reply: "You're sending messages quickly! Give me a moment and try again." });

    let system = NX7_PROMPT;
    const clientId = typeof body.clientId === "string" && /^[0-9a-f-]{36}$/i.test(body.clientId) ? body.clientId : "";
    if (clientId && SB_URL && SB_KEY) {
      const [accR, botR] = await Promise.all([
        rest(`nx7_accounts?user_id=eq.${clientId}&select=plan,trial_ends_at`),
        rest(`nx7_bots?user_id=eq.${clientId}&select=data`)
      ]);
      const acc = ((await accR.json()) as { plan: string; trial_ends_at: string }[])[0];
      const bot = ((await botR.json()) as { data: Bot }[])[0];
      if (!acc || !bot) return json({ reply: "Thanks for your message! Our team will reply shortly." });
      const expired = acc.plan === "trial" && Date.parse(acc.trial_ends_at) < Date.now();
      if (acc.plan === "paused" || expired) return json({ reply: "Thanks for your message! Our team will reply shortly." });
      const usedR = await rest("rpc/nx7_count_reply", { method: "POST", body: JSON.stringify({ uid: clientId }) });
      const used = Number(await usedR.json());
      if (acc.plan === "trial" && used > LIMITS.trial) return json({ reply: "Thanks for your message! Our team will reply shortly." });
      system = clientPrompt(bot.data);
    }

    const turns = (Array.isArray(body.history) ? body.history : [])
      .filter((h: { role?: unknown; content?: unknown }) => (h?.role === "user" || h?.role === "assistant") && typeof h?.content === "string")
      .slice(-12)
      .map((h: { role: string; content: string }) => ({ role: h.role, content: h.content.slice(0, 2000) }));
    if (!turns.length || turns[turns.length - 1].content !== message) turns.push({ role: "user", content: message.slice(0, 2000) });
    while (turns.length && turns[0].role !== "user") turns.shift();

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: 400, system, messages: turns })
    });
    if (!r.ok) { console.error("Anthropic error", r.status, await r.text()); throw new Error("upstream"); }
    const data = await r.json();
    const reply = ((data.content ?? []) as { type: string; text?: string }[]).filter((b) => b.type === "text").map((b) => b.text ?? "").join("\n").trim();
    const quickReplies = clientId ? [] : (/price|cost|plan|how much/i.test(message) ? ["Start free trial", "Book a demo"] : ["Pricing", "Start free trial"]);
    return json({ reply: reply || "Sorry, could you rephrase that?", quickReplies });
  } catch (_e) {
    return json({ error: "unavailable" }, 502); // the widget falls back to its built-in replies
  }
});
