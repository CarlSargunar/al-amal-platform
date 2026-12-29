// Empty on purpose: the browser calls /api on the frontend's own domain, and
// src/middleware.ts passes it on to the backend. That keeps the login cookie
// first-party.
export const API_BASE = "";

async function sendJson<T>(method: string, path: string, data: object): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.message || `Request failed (${res.status})`);
  return body as T;
}

export const postForm = <T>(path: string, data: object) => sendJson<T>("POST", path, data);
export const putForm = <T>(path: string, data: object) => sendJson<T>("PUT", path, data);
