import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getAbout } from "@/lib/about";
import { SITE_URL } from "@/lib/brand";
import { getAllLessons } from "@/lib/lessons";
import credits from "@/lib/photo-credits.generated.json";
import { appText } from "@/components/native/app-text";
import { APP_PAGE_TEXT as T, appHtml } from "@/lib/app-strings";
import { APP_BUILD } from "@/lib/app-build";

// Public: no age question here (lib/age-gate.ts OPEN_PATHS), and open to search engines.
export function generateMetadata(): Metadata {
  const a = getAbout();
  return {
    title: { absolute: a.title },
    description: a.summary,
    alternates: { canonical: `${SITE_URL}/about` },
    robots: { index: true, follow: true },
    openGraph: { title: a.title, description: a.summary, url: `${SITE_URL}/about`, type: "website" },
  };
}

export default function AboutPage() {
  const a = getAbout();
  return (
    <article className="mx-auto max-w-[var(--measure)]">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{a.title}</h1>
      <p className="mt-2 text-lg text-muted-foreground">{a.summary}</p>
      {/* About text comes from our own markdown file in the repo (trusted content). */}
      <div className="prose-lesson about-prose mt-6" dangerouslySetInnerHTML={{ __html: APP_BUILD ? appHtml(a.html) : a.html }} />
      <p className="mt-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-5 py-2.5 font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90">
          Start learning <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </p>
      <ImageCredits />
    </article>
  );
}

/** Image credits for the Train & Test card photos (Brief #25). The licenses don't require credit; we give it anyway. */
function ImageCredits() {
  if (!credits.length) return null;
  const label = new Map(getAllLessons().map((l) => [l.slug.slice(0, 2), l.label]));
  const site = (url: string) => (url.includes("pexels.com") ? "Pexels" : "Unsplash");
  return (
    <section aria-labelledby="image-credits" className="mt-10 border-t pt-6">
      <h2 id="image-credits" className="text-xl font-bold">Image credits</h2>
      <p className="mt-2 text-muted-foreground">
        The photos in the lessons come from Unsplash and Pexels. Their licenses let us use them for free without giving credit. We
        credit the photographers anyway, with thanks.
      </p>
      <details className="mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-sm font-bold text-brand-ink underline underline-offset-4 hover:no-underline">
          Show all {credits.length} photo credits
        </summary>
        <ul className="mt-2 divide-y divide-border text-sm">
          {credits.map((c) => (
            <li key={c.file} className="py-2">
              <span className="font-semibold">{c.cards.join(", ")}</span>{" "}
              <span className="text-muted-foreground">(lesson {c.lessons.map((n) => label.get(n) ?? n).join(", ")})</span>
              <br />
              Photo by {c.photographer} on{" "}
              <a href={c.source} className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-4 hover:no-underline" rel="noopener" target="_blank">
                {site(c.source)}<span className="sr-only">{appText(" (opens in a new tab)", T.opensCredit.app)}</span>
              </a>
              , {c.license}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
