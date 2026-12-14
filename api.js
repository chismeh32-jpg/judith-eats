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
async function request(fn, body) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    signal: AbortSignal.timeout(10000),
    method: "POST",
    headers: { apikey: SB_KEY, "Content-Type": "application/json" },
    cache: "no-store",
    redirect: "error",
    credentials: "omit",
    body: JSON.stringify(body),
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

export function rpc(token, fn, args = {}) {
  return request(fn, { ...args, p_code: token });
}
export async function access(action, credential, args = {}) {
  const response = await request("je_access", { action, credential, args });
  if (response?.error) throw new Error(response.error);
  if (!response) throw new Error("net");
  return response;
}

export async function notify(token, action, extra = {}) {
  const r = await fetch(`${SB_URL}/functions/v1/je-notify`, {
    signal: AbortSignal.timeout(10000),
    method: "POST",
    headers: { apikey: SB_KEY, "Content-Type": "application/json" },
    cache: "no-store",
    redirect: "error",
    credentials: "omit",
    body: JSON.stringify({ token, action, ...extra }),
  });
  if (r.status === 401) throw new Error("auth");
  if (!r.ok) throw new Error("net");
  return r.json();
}
