import { NextResponse, type NextRequest } from "next/server";

const API_ORIGIN =
  process.env.API_ORIGIN || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Serves the API from this domain, so the login cookie is first-party and can be
// SameSite=Lax. A rewrite in next.config can't add headers, and the backend needs
// the visitor's address for its rate limits.
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const headers = new Headers(request.headers);

  // Never pass on values that the visitor sent.
  headers.delete("x-client-ip");
  headers.delete("x-proxy-secret");
  // On Vercel this header is set by the platform, not by the visitor.
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (ip && process.env.PROXY_SECRET) {
    headers.set("x-client-ip", ip);
    headers.set("x-proxy-secret", process.env.PROXY_SECRET);
  }

  return NextResponse.rewrite(new URL(`${pathname}${search}`, API_ORIGIN), { request: { headers } });
}

export const config = { matcher: "/api/:path*" };
