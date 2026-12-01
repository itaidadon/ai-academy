import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What AI Academy stores about you, why, and how to delete it.",
};

// Contact address: replace [contact email] before the beta opens.
const CONTACT = "[contact email]";

const link = "font-semibold text-primary underline underline-offset-4 hover:no-underline";

export default function PrivacyPage() {
  return (
    <article className="prose-lesson mx-auto max-w-[var(--measure)]">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Privacy</h1>
      <p className="mt-3 text-lg text-muted-foreground">The short version: we keep as little as we can, and you can delete it any time.</p>

      <h2 className="mt-8 text-xl font-bold">You don&apos;t need an account</h2>
      <p>
        Every lesson and project works without signing in. Then your progress is saved only in this browser, on this device. We
        can&apos;t see it.
      </p>

      <h2 className="mt-8 text-xl font-bold">If you make an account, we store</h2>
      <ul>
        <li>
          <strong>Your email address</strong>, from Google. It&apos;s how we know it&apos;s you when you sign in.
        </li>
        <li>
          <strong>Your age range</strong> (13 to 15, 16 to 17, or 18 or older). Not your birthday.
        </li>
        <li>
          <strong>Your progress</strong>: which lessons you finished, and your work in projects, so you can carry on from any device.
        </li>
      </ul>
      <p>That&apos;s all. We don&apos;t get your Google password, contacts or anything else from your Google account.</p>

      <h2 className="mt-8 text-xl font-bold">Why we ask your age</h2>
      <p>
        Accounts are for people aged 13 and older. If you&apos;re under 13, we don&apos;t make an account and we don&apos;t save your
        answer anywhere.
      </p>

      <h2 className="mt-8 text-xl font-bold">What we never do</h2>
      <ul>
        <li>No ads.</li>
        <li>We never sell or share your information.</li>
        <li>No tracking across other websites.</li>
      </ul>

      <h2 className="mt-8 text-xl font-bold">Where it&apos;s kept</h2>
      <p>
        Your account and progress are stored with Supabase, a database service we use. Sign-in goes through Google. In your
        browser, we keep your progress and a sign-in key so you stay signed in.
      </p>

      <h2 className="mt-8 text-xl font-bold">How to delete everything</h2>
      <p>
        Go to{" "}
        <Link href="/account" className={link}>
          your account
        </Link>{" "}
        and press <strong>Delete my account</strong>. This deletes your email, age range and progress straight away, and clears
        your progress from this browser. It can&apos;t be undone.
      </p>
      <p>
        Not signed in? Your progress is only in this browser. Clearing your browser&apos;s site data for this website removes it.
      </p>

      <h2 className="mt-8 text-xl font-bold">Questions</h2>
      <p>Email us at {CONTACT}. A real person will answer.</p>
    </article>
  );
}
