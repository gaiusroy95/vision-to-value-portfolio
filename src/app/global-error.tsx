"use client"; // Error boundaries must be Client Components.

import "@/styles/globals.css";

import { useEffect } from "react";

interface GlobalErrorProps {
  error: unknown;
  retry: () => void;
}

/**
 * Replaces the root layout when it fails, so it renders its own document.
 * Brand fonts are unavailable here; system font fallbacks from tokens apply.
 */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-dvh bg-bg text-fg">
        <title>Something went wrong — From Vision to Value</title>
        <main className="mx-auto max-w-(--container-page) px-5 py-24 sm:px-8 md:px-12" role="alert">
          <h1 className="font-display text-display-m">Something went wrong.</h1>
          <p className="mt-4 text-body-l text-fg-muted">
            The site failed to load. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-8 min-h-11 bg-accent-value px-5 font-medium text-on-value"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
