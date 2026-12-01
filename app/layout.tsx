import type { Metadata, Viewport } from "next";
import "./globals.css";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { AccountBoot } from "@/components/account/account-boot";

export const metadata: Metadata = {
  title: { default: "AI Academy", template: "%s · AI Academy" },
  description: "Short, hands-on lessons that explain how AI works. For curious people 13+.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f5f0" },
    { media: "(prefers-color-scheme: dark)", color: "#11161f" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="mx-auto max-w-5xl px-[var(--space-page)] pb-20 pt-8 sm:px-8 sm:pt-12">
          {children}
        </main>
        <footer className="border-t py-6 text-center text-sm text-muted-foreground">
          AI Academy · beta preview ·{" "}
          <Link href="/privacy" className="inline-block rounded-sm font-semibold text-primary underline underline-offset-4 hover:no-underline">
            Privacy
          </Link>
        </footer>
        <AccountBoot />
      </body>
    </html>
  );
}
