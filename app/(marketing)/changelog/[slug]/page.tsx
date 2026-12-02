import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { changelog, getChangelogEntry } from "@/lib/changelog";
import { formatDate } from "@/lib/utils";

// Static Site Generation: one HTML page per entry is built at `next build`.
export function generateStaticParams() {
  return changelog.map((entry) => ({ slug: entry.slug }));
}

// Per-page <title>, description and Open Graph tags, built from the entry.
export async function generateMetadata({ params }: PageProps<"/changelog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const entry = getChangelogEntry(slug);
  if (!entry) return { title: "Not found" };
  return {
    title: entry.title,
    description: entry.summary,
    openGraph: { title: entry.title, description: entry.summary, type: "article", publishedTime: entry.date },
  };
}

export default async function ChangelogEntryPage({ params }: PageProps<"/changelog/[slug]">) {
  const { slug } = await params;
  const entry = getChangelogEntry(slug);
  if (!entry) notFound(); // renders app/not-found.tsx with a 404 status

  return (
    <article className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Link href="/changelog" className="text-brand-600 text-sm hover:underline">
        ← All updates
      </Link>
      <time dateTime={entry.date} className="mt-6 block text-sm text-zinc-500">
        {formatDate(entry.date)}
      </time>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">{entry.title}</h1>
      <div className="mt-6 space-y-4 text-zinc-700">
        {entry.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </article>
  );
}
