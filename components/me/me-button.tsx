"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AvatarIcon } from "@/components/me/avatars";
import { useProfile } from "@/components/me/profile-client";
import { cn } from "@/lib/utils";

/** Header: the round Me button (44px) that opens /me. Shows the picked avatar, or a person outline. */
export function MeButton() {
  const profile = useProfile();
  const here = usePathname() === "/me";
  const name = profile?.nickname;
  return (
    <Link
      href="/me"
      aria-label={name ? `Me: ${name}` : "Me"}
      aria-current={here ? "page" : undefined}
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-full border-2 bg-surface-sunken", here ? "border-primary" : "border-line-strong")}
    >
      <AvatarIcon avatar={profile?.avatar} size={28} />
    </Link>
  );
}

/** Home: "Hi, Nova" above the headline, only when a nickname is saved. */
export function HomeGreeting() {
  const name = useProfile()?.nickname;
  if (!name) return null;
  return <p className="mb-1 font-display text-xl font-bold text-brand-ink">Hi, {name}</p>;
}
