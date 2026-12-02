import Link from "next/link";

import { routes } from "@/config/navigation";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Page not found",
  description: "The page you were looking for doesn't exist.",
  noIndex: true,
});

export default function NotFound() {
  return (
    <div className="mx-auto max-w-(--container-page) px-5 py-24 sm:px-8 md:px-12">
      <p className="font-mono text-label text-fg-subtle uppercase">404</p>
      <h1 className="mt-6 font-display text-display-m">
        <em>Still in low resolution.</em>
      </h1>
      <p className="mt-4 max-w-(--container-measure) text-body-l text-fg-muted">
        This page doesn&apos;t exist, or hasn&apos;t been built yet.
      </p>
      <p className="mt-8">
        <Link href={routes.home}>Return to the homepage</Link>
      </p>
    </div>
  );
}
