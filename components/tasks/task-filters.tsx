"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { PRIORITIES, STATUSES } from "@/lib/constants";
import type { UserSummary } from "@/lib/types";
import { Input, Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";

/**
 * Filters live in the URL (?q=&status=&page=), not in React state, so:
 * - a filtered view can be bookmarked, shared and reloaded,
 * - back/forward walk through filter changes,
 * - the server reads the same URL and renders the matching tasks.
 */
export function TaskFilters({ members }: { members: UserSummary[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // isPending stays true until the server has rendered the new results.
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page"); // a new filter starts from page 1
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  // Wait until typing pauses before updating the URL (one request instead of one per key).
  function onSearchChange(value: string) {
    setQuery(value);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => setParam("q", value.trim()), 300);
  }
  useEffect(() => () => clearTimeout(debounce.current), []);

  const hasFilters = ["q", "status", "priority", "assignee", "sort"].some((k) => searchParams.has(k));

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" aria-busy={isPending}>
      <div className="relative min-w-56 flex-1">
        <label htmlFor="task-search" className="sr-only">
          Search tasks
        </label>
        <Input
          id="task-search"
          type="search"
          placeholder="Search by title or code (e.g. WEB-12)"
          value={query}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <span
          className={cn(
            "border-brand-500 absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin rounded-full border-2 border-t-transparent",
            !isPending && "hidden",
          )}
          aria-hidden
        />
      </div>

      <FilterSelect
        label="Status"
        value={searchParams.get("status") ?? ""}
        onChange={(v) => setParam("status", v)}
        options={STATUSES}
        all="All statuses"
      />
      <FilterSelect
        label="Priority"
        value={searchParams.get("priority") ?? ""}
        onChange={(v) => setParam("priority", v)}
        options={PRIORITIES}
        all="All priorities"
      />
      <FilterSelect
        label="Assignee"
        value={searchParams.get("assignee") ?? ""}
        onChange={(v) => setParam("assignee", v)}
        all="Anyone"
        options={[
          { value: "me", label: "Me" },
          { value: "none", label: "Unassigned" },
          ...members.map((m) => ({ value: m.id, label: m.name })),
        ]}
      />
      <FilterSelect
        label="Sort"
        value={searchParams.get("sort") ?? ""}
        onChange={(v) => setParam("sort", v)}
        all="Newest first"
        options={[
          { value: "oldest", label: "Oldest first" },
          { value: "priority", label: "Highest priority" },
          { value: "due", label: "Due soonest" },
        ]}
      />
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            startTransition(() => router.replace(pathname, { scroll: false }));
          }}
          className="px-2 text-sm text-zinc-500 hover:text-zinc-900"
        >
          Clear
        </button>
      )}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  all,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  all: string;
}) {
  return (
    <Select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="w-auto">
      <option value="">{all}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}
