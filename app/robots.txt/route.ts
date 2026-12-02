import { PRODUCT_NAME, SITE_URL } from "@/lib/brand";
import { robotsTxt } from "@/lib/robots";

// Built once with the site (a plain file at /robots.txt). Rules: lib/robots.ts.
export const dynamic = "force-static";

export function GET() {
  return new Response(robotsTxt(SITE_URL, PRODUCT_NAME), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
