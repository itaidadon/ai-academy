import type { Metadata } from "next";
import { ClearDeviceButton } from "@/components/age/clear-device-button";
import { BackToIntro } from "@/components/onboarding/back-to-intro";
import { PRODUCT_NAME } from "@/lib/brand";
import { appAfter, appSwap, appText } from "@/components/native/app-text";
import { APP_PAGE_TEXT as T } from "@/lib/app-strings";

export const metadata: Metadata = {
  title: "Privacy",
  description: `What ${PRODUCT_NAME} keeps about you during the beta (almost nothing), and how to clear it.`,
};

const CONTACT = "itaidadon@gmail.com";

export default function PrivacyPage() {
  return (
    <article className="prose-lesson mx-auto max-w-[var(--measure)]">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Privacy</h1>
      <p className="text-lg text-muted-foreground">The short version: during the beta, everything stays on your device.</p>

      <h2 className="mt-8 text-xl font-bold">No account, no real name, no email</h2>
      <p>
        You don&apos;t sign up for anything. The app never asks for your real name or email address, and there&apos;s no
        account to make. You can pick a nickname in the intro or on the Me page if you like. Don&apos;t use your real name. It stays on this
        device.
      </p>

      <h2 className="mt-8 text-xl font-bold">What&apos;s saved, and where</h2>
      <ul>
        <li>
          <strong>Your age range</strong> (13 to 17, 18 to 24, or 25 or older), so we don&apos;t ask every time.
        </li>
        <li>
          <strong>Which lessons you&apos;ve finished</strong> (a lesson is finished when you get all its quiz questions
          right), so we can show &ldquo;Done&rdquo; and open the lessons and projects that build on it.
        </li>
        <li>
          <strong>Your progress</strong>, such as your work in a project.
        </li>
        <li>
          <strong>Your XP, badges and day streak</strong>, from the lessons you finish and the buttons you press.
        </li>
        <li>
          <strong>Your theme</strong> (Dark or Light), only if you pick one on the Me page.
        </li>
        <li>
          <strong>Your Reduce motion choice</strong>, only if you change it on the Me page.
        </li>
        <li>
          <strong>Your course map unit list</strong> (open or collapsed, on wider screens), only if you change it.
        </li>
        <li>
          <strong>Your nickname and avatar</strong>, only if you pick them in the intro or on the Me page.
        </li>
        {/* The website's list is unchanged; the iPhone app adds its reminder choices (Brief #36, components/native/app-text.tsx). */}
        {appAfter(
          <li>
            <strong>The avatar extras and title you wear</strong>, only if you pick them on the Me page. You unlock them with XP.
          </li>,
          <li>
            <strong>{T.privacyReminders}</strong>
            {T.privacyRemindersRest}
          </li>
        )}
      </ul>
      {appAfter(
        appSwap(
          <p>
            All of this is saved only in this browser, on this device. It is not sent to us, and we can&apos;t see it. If you
            use another device or browser, you start fresh there.
          </p>,
          <p>{T.privacyWhere.app}</p>
        ),
        <p>{T.privacyRemindersNote}</p>
      )}
      <p>If you&apos;re under 13, we don&apos;t save your answer or anything else.</p>

      <p>The beta feedback form is optional and run by Google Forms. Anything you type there goes to Google and our team, not to the app.</p>

      <h2 className="mt-8 text-xl font-bold">How to clear it</h2>
      <p>{appText("Press this button. It removes everything this app saved on this device: your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, your theme, motion and unit list choices, and your age choice.", T.privacyClear.app)}</p>
      <div>
        <ClearDeviceButton />
      </div>
      <p>{appText("Clearing your browser's data for this website does the same.", T.privacyClearAlt.app)}</p>

      <h2 className="mt-8 text-xl font-bold">What we never do</h2>
      <ul>
        <li>No ads.</li>
        <li>We never sell your data.</li>
      </ul>

      <h2 className="mt-8 text-xl font-bold">Projects that use an AI assistant</h2>
      <p>
        Some projects suggest asking an outside AI assistant for help, such as ChatGPT or Gemini. That&apos;s optional. Those
        are separate services with their own privacy rules, and what you type there goes to them, not to us.
      </p>
      <p>
        <strong>Never paste personal details into an AI assistant</strong>: no names, addresses, phone numbers, passwords, or
        real messages from other people.
      </p>

      <h2 className="mt-8 text-xl font-bold">Questions</h2>
      <p>
        Email us at{" "}
        <a href={`mailto:${CONTACT}`} className="font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          {CONTACT}
        </a>
        .
      </p>
      <BackToIntro />
    </article>
  );
}
