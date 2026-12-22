// Client for the Study Hub Spring Boot backend. The backend lives on its own origin
// (VITE_API_BASE) and authenticates with a Bearer JWT + refresh token returned in JSON,
// so tokens are kept in localStorage and refreshed transparently on expiry.
import type { LoginResponse } from "@/lib/types";

export const API_BASE = "https://api.ascentstudyhub.dev.nikunjdoke.in";

const TOKEN_KEY = "studyhub.jwt";
const REFRESH_KEY = "studyhub.refresh";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const session = {
  token: (): string | null => localStorage.getItem(TOKEN_KEY),
  refresh: (): string | null => localStorage.getItem(REFRESH_KEY),
  set(token: string, refresh: string) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(REFRESH_KEY, refresh);
    emit();
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export class NidofyError extends Error {
  status: number;
  code: number | undefined;
  constructor(status: number, message: string, code?: number) {
    super(message);
    this.name = "NidofyError";
    this.status = status;
    this.code = code;
  }
}

export function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong";
}

export function isNotFound(e: unknown): boolean {
  return e instanceof NidofyError && e.status === 404;
}

type Body = { json?: unknown; form?: FormData };

function raw(method: string, path: string, body?: Body): Promise<Response> {
  const headers: Record<string, string> = {};
  if (body?.json !== undefined) headers["Content-Type"] = "application/json";
  const t = session.token();
  if (t && !path.startsWith("/userauth")) headers.Authorization = `Bearer ${t}`;
  return fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body?.form ?? (body?.json !== undefined ? JSON.stringify(body.json) : undefined),
  });
}

let refreshing: Promise<boolean> | null = null;
function tryRefresh(): Promise<boolean> {
  const rt = session.refresh();
  if (!rt) return Promise.resolve(false);
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const r = await raw("POST", "/userauth/refresh", { json: { refreshToken: rt } });
        if (!r.ok) return false;
        const d = (await r.json()) as LoginResponse;
        session.set(d.token, d.refreshToken || rt);
        return true;
      } catch {
        return false;
      }
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function send(method: string, path: string, body?: Body): Promise<Response> {
  let res = await raw(method, path, body);
  if ((res.status === 401 || res.status === 403) && session.token() && !path.startsWith("/userauth")) {
    const b = (await res.clone().json().catch(() => null)) as { message?: string } | null;
    const tokenProblem = res.status === 401 || /token|jwt|expired|signature/i.test(b?.message ?? "");
    if (tokenProblem) {
      if (await tryRefresh()) res = await raw(method, path, body);
      else session.clear();
    }
  }
  return res;
}

async function fail(res: Response): Promise<never> {
  const b = (await res.json().catch(() => null)) as { message?: string; error?: number } | null;
  throw new NidofyError(res.status, b?.message || `Request failed (${res.status})`, b?.error);
}

async function parse<T>(res: Response): Promise<T> {
  if (!res.ok) return fail(res);
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** fetch() can't report upload progress, so file uploads use XMLHttpRequest. */
function xhrUpload(path: string, form: FormData, onProgress: (pct: number) => void, signal: AbortSignal): Promise<Response> {
  return new Promise((resolve, reject) => {
    const aborted = () => new DOMException("Upload cancelled", "AbortError");
    if (signal.aborted) return reject(aborted());
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}${path}`);
    const t = session.token();
    if (t) xhr.setRequestHeader("Authorization", `Bearer ${t}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => resolve(new Response(xhr.responseText || null, { status: xhr.status }));
    xhr.onerror = () => reject(new Error("Network error. Check your connection and retry."));
    xhr.onabort = () => reject(aborted());
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(form);
  });
}

export const api = {
  upload: async <T,>(path: string, form: FormData, onProgress: (pct: number) => void, signal: AbortSignal): Promise<T> => {
    let res = await xhrUpload(path, form, onProgress, signal);
    if ((res.status === 401 || res.status === 403) && session.token()) {
      const b = (await res.clone().json().catch(() => null)) as { message?: string } | null;
      if (res.status === 401 || /token|jwt|expired|signature/i.test(b?.message ?? "")) {
        if (await tryRefresh()) res = await xhrUpload(path, form, onProgress, signal);
        else session.clear();
      }
    }
    return parse<T>(res);
  },

  get: <T,>(path: string) => send("GET", path).then((r) => parse<T>(r)),

  post: <T,>(path: string, json?: unknown) =>
    send("POST", path, { json: json ?? {} }).then((r) => parse<T>(r)),

  put: <T,>(path: string, json: unknown) =>
    send("PUT", path, { json }).then((r) => parse<T>(r)),

  del: <T,>(path: string) =>
    send("DELETE", path).then((r) => parse<T>(r)),

  form: <T,>(path: string, form: FormData) =>
    send("POST", path, { form }).then((r) => parse<T>(r)),

  blob: async (path: string): Promise<Blob> => {
    const r = await send("GET", path);
    if (!r.ok) return fail(r);
    return r.blob();
  },
};

/** Builds "?a=1&b=2", skipping empty values. */
export function qs(
  params: Record<string, string | number | boolean | null | undefined>
): string {
  const sp = new URLSearchParams();

  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }

  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** Fetches an authenticated file and triggers a browser download. */
export async function downloadFile(url: string, name: string) {
  const blob = await api.blob(`${url}?download=true`);
  const href = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();

  setTimeout(() => URL.revokeObjectURL(href), 5000);
}

/** Opens an authenticated file (pdf, txt, image) in a new tab. */
export async function openFile(url: string) {
  const win = window.open("", "_blank");
  const blob = await api.blob(url);
  const href = URL.createObjectURL(blob);

  if (win) win.location.href = href;
  else window.location.href = href;
}