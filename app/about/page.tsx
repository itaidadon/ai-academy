import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getAbout } from "@/lib/about";
import { SITE_URL } from "@/lib/brand";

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
      <div className="prose-lesson about-prose mt-6" dangerouslySetInnerHTML={{ __html: a.html }} />
      <p className="mt-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-5 py-2.5 font-bold text-primary-foreground shadow-glow-brand hover:bg-primary/90">
          Start learning <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </p>
    </article>
  );
}
