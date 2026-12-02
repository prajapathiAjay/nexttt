"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = { href: string; children: ReactNode };

const base = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors";
const idle = "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900";

/**
 * The only client-side part of the sidebar: it needs usePathname() to highlight the
 * current page. The sidebar around it stays a Server Component.
 *
 * With Cache Components, the URL of a dynamic route isn't known while prerendering, so
 * usePathname() must sit inside <Suspense>. The fallback is the same link without the
 * highlight; it's in the static HTML and swapped for the highlighted version right away.
 */
export function NavLink(props: Props) {
  return (
    <Suspense
      fallback={
        <Link href={props.href} className={cn(base, idle)}>
          {props.children}
        </Link>
      }
    >
      <ActiveNavLink {...props} />
    </Suspense>
  );
}

function ActiveNavLink({ href, children }: Props) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(base, active ? "bg-brand-50 text-brand-700" : idle)}
    >
      {children}
    </Link>
  );
}
