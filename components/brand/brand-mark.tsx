import { PRODUCT_NAME } from "@/lib/brand";

/**
 * The brand mark in the header: the ONE place to swap when the new logo arrives (Brief #29).
 *
 * For now it is a plain text wordmark (the display font and tokens the app already uses). The old
 * placeholder mark (LOGO_MARK in lib/brand.ts, an "L" ribbon) is no longer shown here; it is still the
 * site icon until a new mark is supplied. To add a mark later, put it before the wordmark in this
 * component, inside a 32px `.logo-tile` (app/globals.css), with alt="" since the name is already text.
 */
export function BrandMark() {
  return (
    <span data-brand-mark className="font-display text-lg font-extrabold leading-none tracking-tight text-foreground">
      {PRODUCT_NAME}
    </span>
  );
}
