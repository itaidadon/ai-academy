import type { Avatar } from "@/lib/profile";

/** The 8 original avatar drawings from the Me page design, in theme colours. Decorative (aria-hidden). */
const PARTS: Record<Avatar, React.ReactNode> = {
  robot: (
    <>
      <rect x="7" y="10" width="18" height="15" rx="4" fill="var(--xp-soft)" />
      <circle cx="12.5" cy="17" r="1.6" fill="var(--xp)" stroke="var(--xp)" />
      <circle cx="19.5" cy="17" r="1.6" fill="var(--xp)" stroke="var(--xp)" />
      <path d="M16 10V6M13 22h6" />
    </>
  ),
  rocket: (
    <>
      <path d="M16 4c5 3 7 9 5 16h-10C9 13 11 7 16 4z" fill="var(--brand-soft)" stroke="var(--primary)" />
      <circle cx="16" cy="13" r="2.5" />
      <path d="M11 20l-3 5 5-2M21 20l3 5-5-2" />
    </>
  ),
  owl: (
    <>
      <path d="M8 12l3-5 5 3 5-3 3 5v9a8 8 0 0 1-16 0z" fill="var(--progress-soft)" stroke="var(--gold)" />
      <circle cx="12.5" cy="16" r="2.5" />
      <circle cx="19.5" cy="16" r="2.5" />
      <path d="M15 20l1 1.5 1-1.5" />
    </>
  ),
  planet: (
    <>
      <circle cx="16" cy="16" r="7" fill="var(--streak-soft)" stroke="var(--streak)" />
      <path d="M4 20c4 2 20-4 24-10" />
    </>
  ),
  cube: (
    <>
      <path d="M16 4l10 6v12l-10 6-10-6V10z" fill="var(--brand-soft)" stroke="var(--primary)" />
      <path d="M6 10l10 6 10-6M16 16v12" />
    </>
  ),
  leaf: (
    <>
      <path d="M7 25C7 13 14 7 26 7c0 12-6 19-19 18z" fill="var(--success-soft)" stroke="var(--success)" />
      <path d="M7 25L19 13" />
    </>
  ),
  bolt: <path d="M18 4L8 18h7l-2 10 11-15h-7z" fill="var(--progress-soft)" stroke="var(--gold)" />,
  wave: (
    <>
      <path d="M4 18c3-4 6-4 8 0s5 4 8 0 5-4 8 0" stroke="var(--xp)" />
      <path d="M4 24c3-4 6-4 8 0s5 4 8 0 5-4 8 0" />
    </>
  ),
};

export const AVATAR_NAMES: Record<Avatar, string> = { robot: "Robot", rocket: "Rocket", owl: "Owl", planet: "Planet", cube: "Cube", leaf: "Leaf", bolt: "Bolt", wave: "Wave" };

/** The drawing only (32×32 units, no <svg>), for the avatar with extras. */
export function AvatarArt({ avatar }: { avatar: Avatar | undefined }) {
  return avatar ? (
    <>{PARTS[avatar]}</>
  ) : (
    <>
      <circle cx="16" cy="12" r="5" />
      <path d="M7 27c1-5 5-8 9-8s8 3 9 8" />
    </>
  );
}

export function AvatarIcon({ avatar, size = 28 }: { avatar: Avatar | undefined; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="var(--foreground)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {avatar ? (
        PARTS[avatar]
      ) : (
        // No avatar picked: a neutral person outline.
        <>
          <circle cx="16" cy="12" r="5" />
          <path d="M7 27c1-5 5-8 9-8s8 3 9 8" />
        </>
      )}
    </svg>
  );
}
