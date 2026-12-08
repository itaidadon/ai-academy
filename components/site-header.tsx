import Link from "next/link";
import { BrandMark } from "@/components/brand/brand-mark";
import { StatChips } from "@/components/nav/stat-chips";
import { TopLinks } from "@/components/nav/tab-bar";
import { MeButton } from "@/components/me/me-button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-[var(--space-page)] py-2 sm:gap-4 sm:px-8">
        <Link href="/" className="flex min-h-11 flex-1 items-center gap-2.5 rounded-md sm:flex-none">
          {/* Text wordmark (the product name) until a new logo mark is supplied (components/brand/brand-mark.tsx). */}
          <BrandMark />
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
