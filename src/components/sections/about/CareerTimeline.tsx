import { type ReactNode } from "react";

import { DraftMarker } from "@/components/ui/DraftMarker";
import { TextLink } from "@/components/ui/TextLink";
import { aboutCopy } from "@/content/about";
import { type TimelineEntry } from "@/lib/content/about";
import { cn } from "@/lib/utils/cn";

const copy = aboutCopy.experience;

function Period({ entry }: { entry: TimelineEntry }) {
  const [from, to] = entry.period.split(" – ");
  return (
    <p className="font-mono text-label text-fg-subtle uppercase">
      <time dateTime={entry.start}>{from}</time>
      {" – "}
      {entry.end ? <time dateTime={entry.end}>{to}</time> : copy.present}
    </p>
  );
}

function Details({ entry }: { entry: TimelineEntry }) {
  const meta = [entry.kind ? copy.kinds[entry.kind] : null, entry.location]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-heading-m text-fg">{entry.role}</h3>
        <p className="text-body text-fg-muted">
          {entry.link ? (
            <TextLink href={entry.link} external variant="quiet">
              {entry.organization}
            </TextLink>
          ) : (
            entry.organization
          )}
          {meta && <span className="text-fg-subtle"> · {meta}</span>}
        </p>
      </div>
      {entry.summary && <p className="max-w-measure text-body text-fg-muted">{entry.summary}</p>}
      {entry.highlights && entry.highlights.length > 0 && (
        <ul role="list" className="flex flex-col gap-2">
          {entry.highlights.map((h) => (
            <li key={h} className="flex gap-3 text-body-s text-fg-muted">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-fg-subtle" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Draftable({ isDraft, children }: { isDraft: boolean; children: ReactNode }) {
  return isDraft ? (
    <DraftMarker block label="Draft entry">
      {children}
    </DraftMarker>
  ) : (
    children
  );
}

/**
 * Editorial career timeline (Phase 14). Renders only confirmed entries from
 * src/content/profile.ts (drafts appear marked in development only); the
 * caller hides the section when there are none. The period sits on a left
 * rail; the content column's hairline border is the spine, with a square
 * marker per entry: solid for the current role, hollow for past ones.
 */
export function CareerTimeline({ entries }: { entries: readonly TimelineEntry[] }) {
  return (
    <ol
      role="list"
      aria-label="Professional experience, most recent first"
      className="flex flex-col"
    >
      {entries.map((entry) => (
        <li
          key={`${entry.organization}-${entry.start}`}
          className="grid grid-cols-4 gap-x-4 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6"
        >
          <div className="col-span-full pb-2 sm:col-span-2 sm:pt-1 sm:pb-0 md:col-span-3">
            <Period entry={entry} />
          </div>
          <div className="relative col-span-full border-l border-border pb-12 pl-6 sm:col-span-6 md:col-span-8 md:col-start-5">
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-2 left-0 size-2.5 -translate-x-1/2 border",
                entry.end ? "border-border-control bg-bg" : "border-fg bg-fg",
              )}
            />
            <Draftable isDraft={entry.isDraft}>
              <Details entry={entry} />
            </Draftable>
          </div>
        </li>
      ))}
    </ol>
  );
}
