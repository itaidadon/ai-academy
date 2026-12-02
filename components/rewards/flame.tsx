/** The two-tone filled flame (streak colour outside, gold inside), from the design system. Decorative. */
export function Flame2({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 2.5c1.2 4.2 6.5 6.3 6.5 11.6a6.5 6.5 0 0 1-13 0c0-3.2 2-4.6 3.2-6.6.2 2.2 1.2 3.3 2.3 3.3 0-3.2-1.1-5.3 1-8.3z" fill="var(--streak)" />
      <path d="M12 11.5c.7 2 3 3 3 5.4a3 3 0 0 1-6 0c0-1.6 1-2.4 1.6-3.4.2 1 .7 1.5 1.2 1.5 0-1.4-.4-2.3.2-3.5z" fill="var(--gold-fill)" />
    </svg>
  );
}

/** Gold four-point sparkle at a medallion's top right. Decorative. */
export function Sparkle({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10z" fill="var(--gold)" />
    </svg>
  );
}
