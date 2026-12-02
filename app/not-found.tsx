import Link from "next/link";

// Any URL that matches no route, and any notFound() call without a closer not-found.tsx.
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-brand-600 text-sm font-semibold">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 text-zinc-500">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link href="/" className="text-brand-600 mt-6 inline-block text-sm font-medium hover:underline">
        Go home
      </Link>
    </div>
  );
}
