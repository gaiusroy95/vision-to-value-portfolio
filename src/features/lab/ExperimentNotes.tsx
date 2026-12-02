import { Container } from "@/components/layout/Container";
import { Heading } from "@/components/ui/Typography";
import { labCopy } from "@/content/lab";
import { type ExperimentNotes as Notes } from "@/types/content";

const copy = labCopy.notes;

function Points({ items }: { items: readonly string[] }) {
  return (
    <ul role="list" className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-body-s text-fg-muted">
          <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-fg-subtle" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** The four-part explanation every experiment carries (ADR 0010). */
export function ExperimentNotes({ notes }: { notes: Notes }) {
  return (
    <section id="notes" aria-labelledby="notes-title" className="mt-section-s scroll-mt-24">
      <Container>
        <div className="border-t border-border pt-10">
          <Heading as="h2" id="notes-title" size="display-m">
            {copy.title}
          </Heading>
          <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <h3 className="font-mono text-label text-fg-subtle uppercase">{copy.demonstrates}</h3>
              <p className="font-display text-heading-m text-fg">{notes.demonstrates}</p>
            </div>
            <div className="flex flex-col gap-4">
              <h3 className="font-mono text-label text-fg-subtle uppercase">{copy.how}</h3>
              <ol role="list" className="flex flex-col gap-3">
                {notes.how.map((step, i) => (
                  <li key={step} className="flex gap-3 text-body-s text-fg-muted">
                    <span className="font-mono text-label text-fg-subtle">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex flex-col gap-4">
              <h3 className="font-mono text-label text-fg-subtle uppercase">{copy.concepts}</h3>
              <Points items={notes.concepts} />
            </div>
            <div className="flex flex-col gap-4">
              <h3 className="font-mono text-label text-fg-subtle uppercase">{copy.limitations}</h3>
              <Points items={notes.limitations} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
