"use client";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { useAccount } from "@/lib/account";

/** Header link to the account page: "Sign in" when signed out, "Account" when signed in. */
export function AccountLink() {
  const a = useAccount();
  const signedIn = a.status === "signed-in" || a.status === "needs-age";
  return (
    <Link
      href="/account"
      className="inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-sm font-semibold text-primary hover:bg-muted"
    >
      <UserRound aria-hidden="true" className="size-4" />
      {signedIn ? "Account" : "Sign in"}
    </Link>
  );
}
