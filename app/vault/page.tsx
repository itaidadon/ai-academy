import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getVaultWords } from "@/lib/glossary";
import { getAllLessons } from "@/lib/lessons";
import { getUnits } from "@/lib/units";
import { VaultList, type VaultGroup } from "@/components/vault/vault-list";

export const metadata: Metadata = {
  title: "Word vault",
  description: "Every AI word from the lessons, with a short refresher. Finish a lesson to unlock its words.",
  robots: { index: false, follow: false },
};

export default function VaultPage() {
  const lessons = getAllLessons();
  const words = getVaultWords();
  const groups: VaultGroup[] = getUnits()
    .map((u) => ({
      unit: u.unit,
      title: u.title,
      words: words
        .filter((w) => w.unit === u.unit)
        .flatMap((w) => {
          const l = lessons.find((x) => x.order === w.lesson);
          return l ? [{ ...w, lessonSlug: l.slug, lessonTitle: l.title }] : [];
        }),
    }))
    .filter((g) => g.words.length);

  return (
    <article className="flex flex-col gap-6">
      <header>
        <Link href="/" className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> All lessons
        </Link>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Word vault</h1>
        <p className="mt-2 max-w-[var(--measure)] text-lg text-muted-foreground">Every AI word from the lessons. Tap a word for a quick refresher.</p>
      </header>
      <VaultList groups={groups} />
    </article>
  );
}
