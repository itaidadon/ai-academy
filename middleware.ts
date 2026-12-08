import { NextResponse, type NextRequest } from "next/server";
import { SITE_URL } from "@/lib/brand";
import { canonicalRedirect } from "@/lib/redirect";

// Old workers.dev address (and www) → https://glimzu.com, same path and query (rules and tests: lib/redirect.ts).
// Files the Worker serves straight from its static assets (/_next/static, /brand, ...) skip this step.
// Edge middleware on purpose: Next 16's proxy.ts runs on Node, which OpenNext on Cloudflare calls experimental.
export function middleware(req: NextRequest) {
  const to = canonicalRedirect(req.headers.get("host") ?? req.nextUrl.host, req.nextUrl.pathname, req.nextUrl.search, SITE_URL);
  return to ? NextResponse.redirect(to, 301) : NextResponse.next();
}
