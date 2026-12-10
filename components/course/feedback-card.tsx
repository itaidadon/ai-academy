import { ExternalLink, MessageSquare } from "lucide-react";
import { appText } from "@/components/native/app-text";
import { APP_PAGE_TEXT as T } from "@/lib/app-strings";

/** End of /course: the beta feedback form (opens in a new tab). Shown only when there's a real link. */
export function FeedbackCard({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <section aria-labelledby="feedback-title" className="mt-12 rounded-lg border bg-card p-4 shadow-card sm:p-6">
      <h2 id="feedback-title" className="flex items-center gap-2 text-[21px] font-bold leading-7">
        <MessageSquare aria-hidden="true" className="size-5 text-primary" /> Tell us what you think
      </h2>
      <p className="mt-2 text-muted-foreground">Something confusing, broken or great? Tell us in a short form. It&apos;s optional.</p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface-raised px-5 font-bold hover:bg-muted"
      >
        Open the feedback form <ExternalLink aria-hidden="true" className="size-4" />
        <span className="sr-only">{appText("(opens in a new tab)", T.opensFeedback.app)}</span>
      </a>
    </section>
  );
}
