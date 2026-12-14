// Avisos push de JudEat. Sin JWT: autentica con el token de sesión del dispositivo.
// Las claves VAPID se generan aquí la primera vez y se guardan en Vault (nunca salen de Supabase).
import webpush from "npm:web-push@3.6.7";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGINS = ["https://chismeh32-jpg.github.io", "http://localhost:3000"];
const APP = "https://chismeh32-jpg.github.io/judith-eats/";

async function rpc(fn: string, args: unknown) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`rpc ${fn} ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

let keys: { publicKey: string; privateKey: string } | null = null;
async function vapid() {
  if (keys) return keys;
  keys = await rpc("je_vapid_get", {});
  if (!keys) {
    const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
    const jwk = await crypto.subtle.exportKey("jwk", k.privateKey);
    const pub = new Uint8Array([4, ...unb64(jwk.x!), ...unb64(jwk.y!)]);
    await rpc("je_vapid_set", { p_keys: { publicKey: b64(pub), privateKey: jwk.d } });
    keys = await rpc("je_vapid_get", {}); // si otra petición ganó la carrera, usamos la suya
  }
  return keys!;
}

const clean = (s: unknown, max: number) =>
  typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, max) : "";

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const cors = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Headers": "apikey, content-type, authorization, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body.token === "string" && /^[a-f0-9]{64}$/.test(body.token) ? body.token : null;
    if (!token) return json({ error: "auth" }, 401);
    const targets = await rpc("je_push_targets", { p_code: token });
    if (!targets) return json({ error: "auth" }, 401);
    const k = await vapid();
    if (body.action === "key") return json({ key: k.publicKey });
    if (body.action !== "notify") return json({ error: "invalid" }, 400);
    const text = clean(body.text, 140);
    if (!text) return json({ error: "invalid" }, 400);
    webpush.setVapidDetails(APP, k.publicKey, k.privateKey);
    const payload = JSON.stringify({ title: `${clean(targets.from, 40) || "JudEat"} · JudEat`, body: text });
    let sent = 0;
    for (const sub of targets.subs ?? []) {
      try {
        await webpush.sendNotification(sub, payload, { TTL: 3600, urgency: "high" });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await rpc("je_push_gone", { p_endpoint: sub.endpoint });
      }
    }
    return json({ sent });
  } catch (_e) {
    return json({ error: "server" }, 500);
  }
});
