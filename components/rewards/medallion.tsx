import { Lock } from "lucide-react";
import { Flame2, Sparkle } from "@/components/rewards/flame";
import { cn } from "@/lib/utils";

/**
 * BadgeMedallion (design system): earned = gold ring on gold-soft with the two-tone flame, a sparkle
 * and the gold glow (a soft shadow in light); not yet = sunken disc, dashed ring, lock. Decorative:
 * the badge's name and words next to it carry the meaning.
 */
export function Medallion({ earned, size = 64 }: { earned: boolean; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-pill",
        earned ? "border-[3px] border-gold bg-progress-soft shadow-glow-gold" : "border-2 border-dashed border-line-strong bg-surface-sunken text-ink-faint"
      )}
    >
      {earned ? (
        <>
          <Flame2 size={Math.round(size * 0.47)} />
          <Sparkle size={Math.round(size * 0.25)} className="absolute -right-0.5 -top-1" />
        </>
      ) : (
        <Lock style={{ width: size * 0.36, height: size * 0.36 }} />
      )}
    </span>
  );
}
