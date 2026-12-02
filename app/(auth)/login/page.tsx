import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="text-xl font-semibold">Welcome back</h1>
      <p className="mt-1 text-sm text-zinc-500">Log in to your workspace.</p>
      {/* ?from= and ?expired= are only known at request time, so the form streams in behind
          this boundary. It's rendered on the server, so it's real HTML that works before (or
          without) JavaScript. Everything else on the page is static. */}
      <Suspense fallback={<Skeleton className="mt-6 h-56 w-full" />}>
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-center text-sm text-zinc-500">
        New here?{" "}
        <Link href="/register" className="text-brand-600 font-medium hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}

async function LoginFormWithParams({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const from = typeof params.from === "string" ? params.from : "";
  return <LoginForm from={from} expired={"expired" in params} />;
}
