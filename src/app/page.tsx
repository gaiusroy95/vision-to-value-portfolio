import { capabilities } from "@/content/capabilities";
import { profile } from "@/content/profile";
import { siteConfig } from "@/config/site";
import { collectDrafts } from "@/lib/content/fields";

/**
 * TEMPORARY homepage — verifies the application runs.
 * Replaced by the real Home page in Phase 3 (SITE_ARCHITECTURE.md §2.1).
 * Intentionally unstyled beyond base tokens: no final visual design yet.
 */
export default function HomePage() {
  const drafts = process.env.NODE_ENV === "production" ? [] : collectDrafts(profile);

  return (
    <div className="mx-auto max-w-(--container-page) px-5 py-24 sm:px-8 md:px-12">
      <p className="font-mono text-label text-fg-subtle uppercase">Scaffold · Temporary page</p>

      <h1 className="mt-6 font-display text-display-l font-light">{siteConfig.name}</h1>
      <p className="mt-4 max-w-(--container-measure) text-body-l text-fg-muted">
        {siteConfig.identity}
      </p>

      <section aria-labelledby="status-heading" className="mt-16 max-w-(--container-measure)">
        <h2 id="status-heading" className="text-heading-m font-medium">
          Application status
        </h2>
        <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-body-s">
          <dt className="text-fg-subtle">Framework</dt>
          <dd>Next.js App Router · TypeScript strict · Tailwind CSS</dd>
          <dt className="text-fg-subtle">Capabilities configured</dt>
          <dd>{capabilities.length}</dd>
          <dt className="text-fg-subtle">Environment</dt>
          <dd>{process.env.NODE_ENV}</dd>
        </dl>
      </section>

      {drafts.length > 0 && (
        <section aria-labelledby="drafts-heading" className="mt-16 max-w-(--container-measure)">
          <h2 id="drafts-heading" className="text-heading-m font-medium">
            Draft profile fields <span className="text-status-warning">({drafts.length})</span>
          </h2>
          <p className="mt-2 text-body-s text-fg-muted">
            Development only. Edit <code className="font-mono">src/content/profile.ts</code> to
            verify these. Draft values never render in production.
          </p>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-body-s">
            {drafts.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
