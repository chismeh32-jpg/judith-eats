export const SB_URL = "https://ocncnwxreqllpnozjvwm.supabase.co";
export const SB_KEY = "sb_publishable_NioqFEJe6pqD89tvN7VeaA_YyI2kJR4";
export const ls = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
  del: (k) => {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};
export async function rpc(code, fn, args = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    signal: AbortSignal.timeout(10000),
    method: "POST",
    headers: { apikey: SB_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_code: code, ...args }),
  });
  if (r.status === 401 || r.status === 403) {
    throw new Error("auth");
  }
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    if (j.code === "28000") throw new Error("auth");
    throw new Error("net");
  }
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
