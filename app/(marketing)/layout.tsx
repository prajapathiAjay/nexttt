import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/dal/auth";
import { LinkButton } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";

// (marketing) is a route group: the folder name is not part of the URL. It gives the public
// pages their own layout (this header and footer) without affecting /dashboard etc.
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-zinc-100">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="bg-brand-600 flex size-7 items-center justify-center rounded-lg text-white">✓</span>
            TaskFlow
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/changelog" className="hidden px-3 text-sm text-zinc-600 hover:text-zinc-900 sm:block">
              Changelog
            </Link>
            {/* The header is static. Only this part reads the cookie, so only it waits for the request. */}
            <Suspense fallback={<Skeleton className="h-8 w-40" />}>
              <AuthLinks />
            </Suspense>
          </div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-zinc-100 py-8 text-center text-sm text-zinc-500">
        TaskFlow: a Next.js reference project.
      </footer>
    </div>
  );
}

async function AuthLinks() {
  const user = await getCurrentUser();
  if (user) {
    return (
      <LinkButton href="/dashboard" size="sm">
        Open dashboard
      </LinkButton>
    );
  }
  return (
    <>
      <LinkButton href="/login" variant="ghost" size="sm">
        Log in
      </LinkButton>
      <LinkButton href="/register" size="sm">
        Sign up free
      </LinkButton>
    </>
  );
}
