import Link from "next/link";

// Rendered (with HTTP 403) when a Server Component calls forbidden(), e.g. requireAdmin().
// Needs `experimental.authInterrupts` in next.config.ts.
export default function Forbidden() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-brand-600 text-sm font-semibold">403</p>
      <h1 className="mt-2 text-2xl font-semibold">You don&apos;t have access</h1>
      <p className="mt-2 text-sm text-zinc-500">This page is only for admins.</p>
      <Link href="/dashboard" className="text-brand-600 mt-6 inline-block text-sm font-medium hover:underline">
        Back to your dashboard
      </Link>
    </div>
  );
}
