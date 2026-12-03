"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { useEffect } from "react";

import { routes } from "@/config/navigation";

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : undefined;

  useEffect(() => {
    // Browser console only; connect an error-tracking service here if one is added.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-(--container-page) px-5 py-24 sm:px-8 md:px-12" role="alert">
      <p className="font-mono text-label text-fg-subtle uppercase">Error</p>
      <h1 className="mt-6 font-display text-display-m">Something went wrong.</h1>
      <p className="mt-4 max-w-(--container-measure) text-body-l text-fg-muted">
        An unexpected error interrupted this page. You can try again, or return home.
      </p>
      {digest && <p className="mt-4 font-mono text-body-s text-fg-subtle">Reference: {digest}</p>}
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <button
          type="button"
          onClick={() => retry()}
          className="min-h-11 bg-accent-value px-5 font-medium text-on-value"
        >
          Try again
        </button>
        <Link href={routes.home}>Return to the homepage</Link>
      </div>
    </div>
  );
}
