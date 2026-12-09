// Cloudflare Worker: keeps your Anthropic API key private and answers Verse's questions.
// Setup: create a Worker, paste this, add a secret named ANTHROPIC_API_KEY, deploy,
// then put the Worker URL in AI_ENDPOINT inside englishverse.html.
export default {
  async fetch(req, env) {
    const cors = {
      "Access-Control-Allow-Origin": "https://englishverse.net",
      "Access-Control-Allow-Headers": "content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
    let body;
    try { body = await req.json(); } catch { return new Response("Bad request", { status: 400, headers: cors }); }
    const messages = (body.messages || []).slice(-12).map(m => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content || "").slice(0, 4000),
    }));
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: "claude-sonnet-5-5", max_tokens: 700, messages }),
    });
    const d = await r.json();
    const text = (d.content || []).map(c => c.text || "").join("");
    return new Response(JSON.stringify({ text }), { headers: { ...cors, "content-type": "application/json" } });
  },
};
