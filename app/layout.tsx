import type { Metadata, Viewport } from "next";
import "./globals.css";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { TabBar } from "@/components/nav/tab-bar";
import { AgeGate } from "@/components/age/age-gate";
import { FooterAge } from "@/components/age/footer-age";
import { RewardsHost } from "@/components/rewards/rewards-host";
import { getUnits } from "@/lib/units";
import { allBadges } from "@/lib/rewards";
import { AGE_KEY, OPEN_PATHS } from "@/lib/age-gate";
import { APPLE_TOUCH_ICON, LOGO_MARK, PRODUCT_NAME } from "@/lib/brand";
import { themeScript } from "@/lib/theme";
import { courseNavScript } from "@/lib/course-nav";
import { ThemeSwitch } from "@/components/theme/theme-switch";

// Runs before the page shows: if this device hasn't answered the age question, hide the content
// so it doesn't flash before the question appears. /about and /privacy can always be read.
const ageScript = `try{var a=localStorage.getItem(${JSON.stringify(AGE_KEY)}),p=location.pathname,o=${JSON.stringify(OPEN_PATHS)};if(["13-15","16-17","18+"].indexOf(a)<0&&!o.some(function(x){return p===x||p.indexOf(x+"/")===0}))document.documentElement.dataset.age="ask"}catch(e){}`;

export const metadata: Metadata = {
  title: { default: PRODUCT_NAME, template: `%s · ${PRODUCT_NAME}` },
  icons: { icon: [{ url: LOGO_MARK, type: "image/svg+xml" }], apple: [{ url: APPLE_TOUCH_ICON, sizes: "180x180" }] },
  description: "Short, hands-on lessons that explain how AI works. For curious people 13+.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F5F0" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1622" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Points and badges use the units on the site (hidden or unreleased units don't count yet).
  const rewardUnits = getUnits().map((u) => ({ unit: u.unit, lessons: u.lessons }));
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: courseNavScript }} />
        <script dangerouslySetInnerHTML={{ __html: ageScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <SiteHeader />
        <AgeGate />
        <RewardsHost units={rewardUnits} badges={allBadges(rewardUnits)} />
        <div id="site-content">
          <main id="main" className="mx-auto max-w-5xl px-[var(--space-page)] pb-16 pt-6 sm:px-8 sm:pt-10">
            {children}
          </main>
          <footer className="border-t px-[var(--space-page)] pb-24 pt-6 text-center text-sm text-muted-foreground sm:pb-6">
            <div className="mb-5">
              <ThemeSwitch />
            </div>
            <div className="footer-meta">
            {PRODUCT_NAME} · beta preview ·{" "}
            <Link href="/about" className="inline-flex min-h-11 items-center rounded-sm px-1 font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
              About
            </Link>
            ·{" "}
            <Link href="/privacy" className="inline-flex min-h-11 items-center rounded-sm px-1 font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
              Privacy
            </Link>
            <FooterAge />
            </div>
          </footer>
          <TabBar />
        </div>
      </body>
    </html>
  );
}
