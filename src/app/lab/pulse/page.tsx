import { Container } from "@/components/layout/Container";
import { routes } from "@/config/navigation";
import { getExperiment } from "@/content/lab";
import { PulseDashboard } from "@/features/pulse/PulseDashboard";
import { ExperimentNotes } from "@/features/lab/ExperimentNotes";
import { ExperimentShell } from "@/features/lab/ExperimentShell";
import { LabIntro } from "@/features/lab/LabIntro";
import { createPageMetadata } from "@/lib/metadata";
import { LabJsonLd } from "@/features/lab/LabJsonLd";

export const metadata = createPageMetadata({
  title: "Pulse · Infrastructure monitoring",
  description:
    "Synthetic service telemetry with health indicators, latency charts, incident and event logs, and failure injection, with real measurements clearly separated.",
  path: `${routes.lab}/pulse`,
});

export default function Page() {
  const notes = getExperiment("pulse")?.notes;
  return (
    <div className="pt-12 pb-section-s md:pt-16">
      <LabIntro
        slug="pulse"
        description="Six simulated services report their health. Inject a fault, watch it spread to the services that depend on it, and see incidents open and resolve. Real measurements are kept apart and labelled."
      />
      <Container>
        <LabJsonLd slug="pulse" />
        <ExperimentShell name="Pulse">
          <PulseDashboard />
        </ExperimentShell>
      </Container>
      {notes && <ExperimentNotes notes={notes} />}
    </div>
  );
}
