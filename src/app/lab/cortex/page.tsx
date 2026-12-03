import { Container } from "@/components/layout/Container";
import { LabStatus } from "@/components/ui/StatusIndicator";
import { TextLink } from "@/components/ui/TextLink";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { serverEnv, serverFeatures } from "@/config/env.server";
import { CortexWorkspace } from "@/features/cortex/CortexWorkspace";
import { createPageMetadata } from "@/lib/metadata";
import { LabJsonLd } from "@/features/lab/LabJsonLd";

export const metadata = createPageMetadata({
  title: "Cortex · AI knowledge workspace",
  description:
    "Ask questions about a library of documents and get answers with citations to the exact passages used. Runs as a labelled simulation, with optional live AI.",
  path: `${routes.lab}/cortex`,
});

/**
 * /lab/cortex — interactive demonstration. Only non-secret configuration
 * reaches the client: whether live mode is available, and which model it uses.
 */
export default function CortexLabPage() {
  const liveAvailable = serverFeatures.labAi;
  return (
    <div className="pt-12 pb-section-s md:pt-16">
      <Container>
        <LabJsonLd slug="cortex" />
        <div className="mb-10 grid grid-cols-4 gap-x-4 gap-y-6 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
          <div className="col-span-full flex flex-col gap-5 md:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <Label tone="default">Lab · 01</Label>
              <LabStatus status={liveAvailable ? "LIVE AI" : "SIMULATION"} />
            </div>
            <Heading as="h1" size="display-l">
              Cortex
            </Heading>
          </div>
          <div className="col-span-full flex flex-col gap-4 md:col-span-4 md:col-start-9 md:self-end">
            <Text tone="muted">
              An AI knowledge workspace: choose documents, ask a question, and every answer points
              to the exact passages it came from.
            </Text>
            <TextLink
              href={`${routes.work}/cortex`}
              variant="quiet"
              className="self-start text-body-s"
            >
              Read how it was built
            </TextLink>
          </div>
        </div>
        <CortexWorkspace
          liveAvailable={liveAvailable}
          liveModel={liveAvailable ? serverEnv.cortex.model : null}
        />
      </Container>
    </div>
  );
}
