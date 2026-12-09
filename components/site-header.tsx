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
          {/* Itai's fox (188x224, drawing centred in its canvas) at 28 px tall, about 23.5 px wide, centred in a
              32 px tile with his tile's corner ratio (48/256 x 32 = 6 px). The tile and glow come from the theme
              (--logo-tile, --logo-glow): his dark tile + teal glow in dark, nothing in light. Decorative: alt="". */}
          <span className="logo-tile flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[6px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO_MARK} alt="" width={24} height={28} className="h-7 w-auto" />
          </span>
          {/* Phones and small tablets (under 768 px) drop the wordmark so the links, chips and Me button fit;
              it stays as the link's name. */}
          <span className="sr-only md:not-sr-only">{PRODUCT_NAME}</span>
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
