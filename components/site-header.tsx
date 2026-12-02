import Link from "next/link";
import { LOGO_MARK, PRODUCT_NAME } from "@/lib/brand";

export function SiteHeader() {
  return (
    <header className="border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-[var(--space-page)] py-3 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 rounded-md font-display text-lg font-bold">
          {/* The mark's drawing fills about 60% of its canvas (x 60-206, y 20-196 of 240), so it's drawn at
              38 px and nudged to centre its drawing inside a 30 px tile
              (light behind it in dark mode, where its navy parts would fade). Decorative: alt="". */}
          <span className="logo-tile flex size-[30px] shrink-0 items-center justify-center overflow-hidden rounded-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO_MARK} alt="" width={38} height={38} className="size-[38px] max-w-none -translate-x-[2px] translate-y-[2px]" />
          </span>
          <span>{PRODUCT_NAME}</span>
        </Link>
        <span className="rounded-pill border border-dashed px-3 py-0.5 text-xs font-semibold text-muted-foreground">
          Beta
        </span>
      </div>
    </header>
  );
}
