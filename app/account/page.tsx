import type { Metadata } from "next";
import Link from "next/link";
import { AccountPanel } from "@/components/account/account-panel";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-[var(--measure)]">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Your account</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        An account is optional. It lets you keep your progress when you switch devices. Read{" "}
        <Link href="/privacy" className="font-semibold text-primary underline underline-offset-4 hover:no-underline">
          what we store
        </Link>
        .
      </p>
      <div className="mt-8">
        <AccountPanel />
      </div>
    </div>
  );
}
