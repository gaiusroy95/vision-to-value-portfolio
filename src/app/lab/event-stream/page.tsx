import { Container } from "@/components/layout/Container";
import { routes } from "@/config/navigation";
import { getExperiment } from "@/content/lab";
import { LazyStreamLab } from "@/features/event-stream/LazyStreamLab";
import { ExperimentNotes } from "@/features/lab/ExperimentNotes";
import { ExperimentShell } from "@/features/lab/ExperimentShell";
import { LabIntro } from "@/features/lab/LabIntro";
import { createPageMetadata } from "@/lib/metadata";
import { LabJsonLd } from "@/features/lab/LabJsonLd";

export const metadata = createPageMetadata({
  title: "Event Stream · Real-time visualisation",
  description:
    "A live synthetic event stream aggregated in a rolling window and drawn on a canvas, with measured frame and draw times.",
  path: `${routes.lab}/event-stream`,
});

export default function Page() {
  const notes = getExperiment("event-stream")?.notes;
  return (
    <div className="pt-12 pb-section-s md:pt-16">
      <LabIntro
        slug="event-stream"
        description="A live stream of synthetic product events, aggregated over a rolling minute and drawn as it arrives. Change the rate, trigger a burst, pause or reset."
      />
      <Container>
        <LabJsonLd slug="event-stream" />
        <ExperimentShell name="Event Stream">
          <LazyStreamLab />
        </ExperimentShell>
      </Container>
      {notes && <ExperimentNotes notes={notes} />}
    </div>
  );
}
