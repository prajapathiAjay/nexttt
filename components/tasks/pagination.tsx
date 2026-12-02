import Link from "next/link";
import { cn } from "@/lib/utils";

/** Server Component: plain links, so pagination works without JavaScript and every page has a URL. */
export function Pagination({
  page,
  pageCount,
  total,
  searchParams,
  basePath,
}: {
  page: number;
  pageCount: number;
  total: number;
  searchParams: Record<string, string | string[] | undefined>;
  basePath: string;
}) {
  if (pageCount <= 1)
    return (
      <p className="mt-4 text-sm text-zinc-500">
        {total} {total === 1 ? "task" : "tasks"}
      </p>
    );

  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (typeof value === "string" && key !== "page") params.set(key, value);
    }
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const link = "rounded-lg px-3 py-1.5 text-sm ring-1 ring-zinc-200";
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between">
      <p className="text-sm text-zinc-500">
        Page {page} of {pageCount} · {total} tasks
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={cn(link, "bg-white hover:bg-zinc-50")} scroll={false}>
            Previous
          </Link>
        ) : (
          <span className={cn(link, "text-zinc-300")}>Previous</span>
        )}
        {page < pageCount ? (
          <Link href={hrefFor(page + 1)} className={cn(link, "bg-white hover:bg-zinc-50")} scroll={false}>
            Next
          </Link>
        ) : (
          <span className={cn(link, "text-zinc-300")}>Next</span>
        )}
      </div>
    </nav>
  );
}
