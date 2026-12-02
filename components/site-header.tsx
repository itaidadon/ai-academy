import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/brand";

export function SiteHeader() {
  return (
    <header className="border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-[var(--space-page)] py-3 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 rounded-md font-display text-lg font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" width={32} height={32} />
          <span>{PRODUCT_NAME}</span>
        </Link>
        <span className="rounded-pill border border-dashed px-3 py-0.5 text-xs font-semibold text-muted-foreground">
          Beta
        </span>
      </div>
    </header>
  );
}
