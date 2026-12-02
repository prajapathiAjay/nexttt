import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { NavLink } from "@/components/app/nav-link";
import { AdminNavLink, UserMenu } from "@/components/app/user-menu";
import { Skeleton } from "@/components/ui/misc";

/**
 * The signed-in app's shell.
 *
 * - The layout itself is static: it never awaits the session at the top level, so the
 *   sidebar and header are prerendered and appear instantly. Only <UserMenu> and
 *   <AdminNavLink> read the cookie, each inside its own <Suspense>.
 * - There's no auth check here: proxy.ts redirects signed-out visitors, and every page's
 *   data call goes through requireUser().
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-zinc-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <div className="flex h-16 items-center px-5">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <span className="bg-brand-600 flex size-7 items-center justify-center rounded-lg text-white">✓</span>
            TaskFlow
          </Link>
        </div>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
          <NavLink href="/dashboard">Dashboard</NavLink>
          <NavLink href="/projects">Projects</NavLink>
          <NavLink href="/settings">Settings</NavLink>
          <Suspense fallback={null}>
            <AdminNavLink />
          </Suspense>
        </nav>
      </aside>

      <div className="min-w-0">
        <header className="flex h-16 items-center justify-end border-b border-zinc-200 bg-white px-4 sm:px-8">
          <Suspense fallback={<Skeleton className="h-8 w-48" />}>
            <UserMenu />
          </Suspense>
        </header>
        <main className="px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
