import type { Metadata, Viewport } from "next";
import "./globals.css";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { TabBar } from "@/components/nav/tab-bar";
import { AgeGate } from "@/components/age/age-gate";
import { FooterAge } from "@/components/age/footer-age";
import { RewardsHost } from "@/components/rewards/rewards-host";
import { HomeScreenTip } from "@/components/day2/home-screen-tip";
// iPhone app build only (Brief #36). On the website build "@/components/native/app-only" is a file of stand-ins that
// render nothing and import nothing (next.config.ts swaps in the real one for the app build), so no app code ships.
import { AppHomeScreenTip, NativeHost, NudgeCard } from "@/components/native/app-only";
import { APP_BUILD, coldLoadScript } from "@/lib/app-build";
import { rewardUnits } from "@/lib/units";
import { allBadges } from "@/lib/rewards";
import { ageHeadScript } from "@/lib/age-gate";
import { getAllLessons } from "@/lib/lessons";
import { APPLE_TOUCH_ICON, FAVICON_16, FAVICON_32, FAVICON_SVG, PRODUCT_NAME, SITE_DESCRIPTION, SITE_URL } from "@/lib/brand";
import { themeScript } from "@/lib/theme";
import { courseNavScript } from "@/lib/course-nav";
import { motionScript } from "@/lib/profile";

// Runs before the page shows: maps an old saved age bracket to the new ones, and if this device hasn't
// answered the age question, hides the content so it doesn't flash before the intro or the question
// appears. /about and /privacy can always be read. (lib/age-gate.ts)
const ageScript = ageHeadScript();

export const metadata: Metadata = {
  // Relative canonical and share (Open Graph) links resolve against the live address, not the server they ran on.
  metadataBase: new URL(SITE_URL),
  title: { default: PRODUCT_NAME, template: `%s · ${PRODUCT_NAME}` },
  // The tab icon is the fox on Itai's light tile (SVG), with PNG copies for browsers without SVG icons.
  // The web manifest (app/manifest.ts) adds the home-screen and install icons.
  icons: {
    icon: [
      { url: FAVICON_SVG, type: "image/svg+xml" },
      { url: FAVICON_32, type: "image/png", sizes: "32x32" },
      { url: FAVICON_16, type: "image/png", sizes: "16x16" },
    ],
    apple: [{ url: APPLE_TOUCH_ICON, sizes: "180x180" }],
  },
  description: SITE_DESCRIPTION,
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
  const units = rewardUnits();
  // The intro's last screen offers lesson 1.1 (the first lesson in course order).
  const l1 = getAllLessons().find((l) => l.label === "1.1") ?? getAllLessons().find((l) => l.seq === 1)!;
  const firstLesson = { href: `/lessons/${l1.slug}`, title: l1.title, minutes: l1.minutes };
  return (
    // data-scroll-behavior: the page scrolls smoothly for in-page jumps (globals.css), but Next switches that off
    // while it changes pages, so a new lesson opens at its top instead of gliding up from the old scroll spot
    // (audit Dec 8: after "Next" on a phone the title ended under the header).
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        {/* iPhone app build only (Brief #36): coldLoadScript() runs first, in the same tag (so the website's <head> is
            unchanged). It marks <html data-native> inside the app, adds the CSS that swaps app words for website
            words, and sends a deep address loaded cold to Home first (lib/app-build.ts). */}
        <script dangerouslySetInnerHTML={{ __html: APP_BUILD ? `${coldLoadScript()};${themeScript}` : themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: courseNavScript }} />
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
        <script dangerouslySetInnerHTML={{ __html: ageScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        {/* Two skip links, one shown at a time (globals.css): to the page, or to the intro / age question
            while those show instead of the page. */}
        <a
          href="#main"
          className="skip-page sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <a
          href="#gate-main"
          className="skip-gate sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <SiteHeader />
        <AgeGate firstLesson={firstLesson} />
        <RewardsHost units={units} badges={allBadges(units)} />
        {/* iPhone app build (Brief #36): no "add to home screen" tip inside the app; storage sync, reminders, Safari
            links and the "Want a nudge?" card. One slot, so the website's page data is unchanged. */}
        {APP_BUILD ? (
          <>
            <AppHomeScreenTip firstLesson={l1.order} />
            <NativeHost />
            <NudgeCard firstLesson={l1.order} />
          </>
        ) : (
          <HomeScreenTip firstLesson={l1.order} />
        )}
        <div id="site-content">
          <main id="main" className="mx-auto max-w-5xl px-[var(--space-page)] pb-16 pt-6 sm:px-8 sm:pt-10">
            {children}
          </main>
          <footer className="border-t px-[var(--space-page)] pb-24 pt-6 text-center text-sm text-muted-foreground sm:pb-6">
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
