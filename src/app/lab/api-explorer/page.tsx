import { Container } from "@/components/layout/Container";
import { routes } from "@/config/navigation";
import { getExperiment } from "@/content/lab";
import { ApiExplorer } from "@/features/api-explorer/ApiExplorer";
import { ExperimentNotes } from "@/features/lab/ExperimentNotes";
import { ExperimentShell } from "@/features/lab/ExperimentShell";
import { LabIntro } from "@/features/lab/LabIntro";
import { createPageMetadata } from "@/lib/metadata";
import { LabJsonLd } from "@/features/lab/LabJsonLd";

export const metadata = createPageMetadata({
  title: "API Explorer · Requests, responses and errors",
  description:
    "Send real requests to local demo endpoints and inspect parameters, responses, measured response times and error handling.",
  path: `${routes.lab}/api-explorer`,
});

export default function Page() {
  const notes = getExperiment("api-explorer")?.notes;
  return (
    <div className="pt-12 pb-section-s md:pt-16">
      <LabIntro
        slug="api-explorer"
        description="Send real requests to safe demo endpoints on this site and inspect what goes out and what comes back: parameters, status codes, timing, validation errors and timeouts."
      />
      <Container>
        <LabJsonLd slug="api-explorer" />
        <ExperimentShell name="API Explorer">
          <ApiExplorer />
        </ExperimentShell>
      </Container>
      {notes && <ExperimentNotes notes={notes} />}
    </div>
  );
}
