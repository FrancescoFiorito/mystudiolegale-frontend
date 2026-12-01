import { storage } from "@/src/utils/storage";

const BASE = (process.env.EXPO_PUBLIC_BACKEND_URL || "").replace(/\/$/, "");

export const TOKEN_KEY = "mystudiolegale_token";

// `detail` puo' essere una stringa (errore applicativo) o, sugli errori 422,
// la lista di errori di validazione di Pydantic ([{type, loc, msg, ...}]):
// senza questo controllo new Error(detail) la mostrerebbe come "[object
// Object]" invece del messaggio leggibile.
function messaggioErrore(detail: any, fallback: string): string {
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail.length) {
    const msgs = detail.map((d) => d?.msg).filter(Boolean);
    if (msgs.length) return msgs.join("; ");
  }
  return fallback;
}

async function req<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = await storage.secureGet<string>(TOKEN_KEY, "");
  const headers: any = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const url = `${BASE}/api${path}`;
  const res = await fetch(url, { ...opts, headers });
  if (!res.ok) {
    let msg = `Errore ${res.status}`;
    let codice: string | undefined;
    try {
      const j = await res.json();
      msg = messaggioErrore(j.detail, msg);
      if (typeof j.codice === "string") codice = j.codice;
    } catch {}
    // `codice` (facoltativo) e' un identificatore leggibile dalla macchina, es. "credito_zero" (modelli di atti).
    throw Object.assign(new Error(msg), codice ? { codice } : {});
  }
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  return (await res.text()) as any;
}

async function upload<T = any>(path: string, form: FormData): Promise<T> {
  const token = await storage.secureGet<string>(TOKEN_KEY, "");
  const headers: any = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}/api${path}`, { method: "POST", body: form, headers });
  if (!res.ok) {
    let msg = `Errore ${res.status}`;
    try {
      const j = await res.json();
      msg = messaggioErrore(j.detail, msg);
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  // `opts` e' opzionale e retrocompatibile: serve principalmente a passare
  // un AbortSignal (es. `{ signal }`) per annullare una ricerca superata da
  // una piu' recente, senza rompere le chiamate esistenti che non lo usano.
  get: <T = any>(p: string, opts?: RequestInit) => req<T>(p, opts),
  post: <T = any>(p: string, body?: any) => req<T>(p, { method: "POST", body: JSON.stringify(body || {}) }),
  put: <T = any>(p: string, body?: any) => req<T>(p, { method: "PUT", body: JSON.stringify(body || {}) }),
  patch: <T = any>(p: string, body?: any) => req<T>(p, { method: "PATCH", body: JSON.stringify(body || {}) }),
  del: <T = any>(p: string) => req<T>(p, { method: "DELETE" }),
  upload,
  base: BASE,
  async authHeader() {
    const token = await storage.secureGet<string>(TOKEN_KEY, "");
    return token ? { Authorization: `Bearer ${token}` } : {};
  },
};
