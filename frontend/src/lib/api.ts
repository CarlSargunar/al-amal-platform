// The browser calls /api on this site's own domain, and src/middleware.ts passes
// it on to the backend. That keeps the login cookie first-party.

const OFFLINE = "تعذر الوصول إلى المنصة. تحقق من الاتصال وحاول مرة أخرى.";
const GENERAL = "حدث خطأ غير متوقع. حاول مرة أخرى بعد قليل.";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

async function send<T>(method: string, path: string, data?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      ...(data ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) } : {}),
    });
  } catch {
    throw new ApiError(0, OFFLINE);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    // Some answers are technical and in English. Only Arabic ones are for users.
    const text = [body?.message, body?.error].find((m) => typeof m === "string" && /[\u0600-\u06FF]/.test(m));
    throw new ApiError(res.status, text ?? GENERAL);
  }
  return body as T;
}

export const get = <T>(path: string) => send<T>("GET", path);
export const post = <T>(path: string, data?: object) => send<T>("POST", path, data);
export const put = <T>(path: string, data: object) => send<T>("PUT", path, data);
export const del = <T>(path: string) => send<T>("DELETE", path);

export const errorText = (err: unknown) => (err instanceof ApiError ? err.message : GENERAL);


// Used by the old pages until they are removed.
export const API_BASE = "";
export const postForm = post;
export const putForm = put;
