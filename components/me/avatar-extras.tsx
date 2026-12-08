import { AvatarArt } from "@/components/me/avatars";
import type { Avatar } from "@/lib/profile";
import type { ExtraKey, Wear } from "@/lib/milestones";

// The avatar with its extras (Brief #28 handoff §2–3): one 56×56 drawing, decorative (aria-hidden);
// the control or row around it carries the name. Layers, bottom to top:
// 1 disc (surface-sunken) · 2 Dot grid · 3 avatar drawing · 4 ring (default, Sky or Gold; or the
// Me header's "Orbit" frame) · 5 Check pin (bottom right) · 6 Spark (top right). Existing tokens only.

/** Dot grid: dots (r 1.5) on a 6.5px grid between r 17.5 and 22.6, so they never sit under the drawing or a ring. */
const DOTS: [number, number][] = (() => {
  const p: [number, number][] = [];
  for (let x = 3.5; x < 56; x += 6.5)
    for (let y = 3.5; y < 56; y += 6.5) {
      const d = Math.hypot(x - 28, y - 28);
      if (d > 17.5 && d < 22.6) p.push([x, y]);
    }
  return p;
})();

/** Four-point star for the Spark: outer R, inner r. */
function star(cx: number, cy: number, R: number, r: number): string {
  let d = "";
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const k = i % 2 ? r : R;
    d += (i ? "L" : "M") + (cx + k * Math.cos(a)).toFixed(2) + " " + (cy + k * Math.sin(a)).toFixed(2);
  }
  return d + "Z";
}
const SPARK = star(45.5, 10.5, 9, 3.1);
const STUDS: [number, number][] = [[28, 2.6], [53.4, 28], [28, 53.4], [2.6, 28]];

const FAINT = "var(--ink-faint)";

export type Worn = Pick<Wear, "ring" | "dots" | "pin" | "spark">;
/** Just one extra, for a tile or a row preview. */
export const oneExtra = (k: ExtraKey): Worn => (k === "sky" || k === "gold" ? { ring: k } : { [k]: true });

export function AvatarWithExtras({
  avatar,
  worn = {},
  size = 56,
  frame = false,
  locked = false,
  selected = false,
  className,
}: {
  avatar: Avatar | undefined;
  worn?: Worn;
  size?: number;
  /** The Me page header's teal "Orbit" frame, used only when no ring is worn. */
  frame?: boolean;
  /** The locked look: ink-faint, no fills, a dashed ring. */
  locked?: boolean;
  /** The picked option in the avatar picker: a 3px brand ring (never gold). */
  selected?: boolean;
  className?: string;
}) {
  const L = locked;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ display: "block", flex: "none" }}
      data-extras={[worn.ring, worn.dots && "dots", worn.pin && "pin", worn.spark && "spark", frame && !worn.ring && !L && "orbit", L && "locked"].filter(Boolean).join(" ") || "none"}
    >
      <circle cx="28" cy="28" r="26" fill="var(--surface-sunken)" />
      {worn.dots && (
        <g fill={L ? FAINT : "var(--line-strong)"} data-extra="dots">
          {DOTS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />
          ))}
        </g>
      )}
      <g
        transform="translate(12 12)"
        stroke={L ? FAINT : "var(--foreground)"}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={L ? "av-locked" : undefined}
      >
        <AvatarArt avatar={avatar} />
      </g>
      {worn.ring === "sky" ? (
        <circle cx="28" cy="28" r="26.2" stroke={L ? FAINT : "var(--xp)"} strokeWidth="3.5" data-extra="sky" />
      ) : worn.ring === "gold" ? (
        <g data-extra="gold">
          <circle cx="28" cy="28" r="26.2" stroke={L ? FAINT : "var(--gold)"} strokeWidth="3.5" />
          {STUDS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill={L ? "var(--surface-sunken)" : "var(--gold-fill)"} stroke={L ? FAINT : "var(--gold)"} strokeWidth="1.4" />
          ))}
        </g>
      ) : frame && !L ? (
        // "Orbit": thin outer ring, a dotted inner ring and two satellites on the left. Brand teal, never gold.
        <g data-extra="orbit">
          <circle cx="28" cy="28" r="26.4" stroke="var(--brand)" strokeWidth="1.6" />
          <circle cx="28" cy="28" r="24.3" stroke="var(--brand)" strokeWidth="1" strokeDasharray="1.2 2.4" strokeLinecap="round" />
          <circle cx="9.4" cy="9.4" r="3" fill="var(--brand)" stroke="var(--background)" strokeWidth="1.5" />
          <circle cx="9.4" cy="46.6" r="2.2" fill="var(--brand)" stroke="var(--background)" strokeWidth="1.5" />
        </g>
      ) : (
        <circle
          cx="28"
          cy="28"
          r="26.25"
          stroke={selected ? "var(--brand)" : "var(--line-strong)"}
          strokeWidth={selected ? 3 : 1.5}
          strokeDasharray={L ? "4 3" : undefined}
        />
      )}
      {worn.pin && (
        <g data-extra="pin">
          <circle cx="45.5" cy="45.5" r="8.5" fill={L ? "var(--surface-sunken)" : "var(--success)"} stroke={L ? FAINT : "var(--background)"} strokeWidth="2" />
          <path d="M41.6 45.7l2.7 2.7 5.2-5.3" stroke={L ? FAINT : "var(--background)"} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {worn.spark && (
        <g data-extra="spark">
          <path d={SPARK} stroke="var(--background)" strokeWidth="3.5" strokeLinejoin="round" />
          <path d={SPARK} fill={L ? "var(--surface-sunken)" : "var(--gold-fill)"} stroke={L ? FAINT : "var(--gold)"} strokeWidth="1.4" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}
