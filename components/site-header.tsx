import Link from "next/link";
import { LOGO_MARK, PRODUCT_NAME } from "@/lib/brand";
import { StatChips } from "@/components/nav/stat-chips";
import { TopLinks } from "@/components/nav/tab-bar";
import { MeButton } from "@/components/me/me-button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-[var(--space-page)] py-2 sm:gap-4 sm:px-8">
        <Link href="/" className="flex min-h-11 flex-1 items-center gap-2.5 rounded-md font-display text-lg font-extrabold sm:flex-none">
          {/* The mark's drawing fills about 60% of its canvas (x 60-206, y 20-196 of 240), so it's drawn at
              40 px and nudged to centre its drawing inside a 32 px tile
              (light behind it in the dark theme, where its navy parts would fade). Decorative: alt="". */}
          <span className="logo-tile flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO_MARK} alt="" width={40} height={40} className="size-10 max-w-none -translate-x-[2px] translate-y-[2px]" />
          </span>
          {/* Phones drop the wordmark so the chips and the Me button fit at 375px; it stays as the link's name. */}
          <span className="sr-only sm:not-sr-only">{PRODUCT_NAME}</span>
        </Link>
        <span className="header-extras flex flex-1 items-center justify-end gap-2 sm:gap-4">
          <span className="hidden flex-1 sm:block"><TopLinks /></span>
          <StatChips />
          <MeButton />
        </span>
      </div>
    </header>
  );
}
