import { Container } from "@/components/layout/Container";
import { LabStatus } from "@/components/ui/StatusIndicator";
import { TextLink } from "@/components/ui/TextLink";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { FlowPilotWorkspace } from "@/features/flowpilot/FlowPilotWorkspace";
import { createPageMetadata } from "@/lib/metadata";
import { LabJsonLd } from "@/features/lab/LabJsonLd";

export const metadata = createPageMetadata({
  title: "FlowPilot · Workflow automation editor",
  description:
    "Build business automations on a visual canvas: triggers, actions and conditions, validated first and run step by step against synthetic data.",
  path: `${routes.lab}/flowpilot`,
});

/** /lab/flowpilot — interactive demonstration. Fully client-side; every integration is simulated. */
export default function FlowPilotLabPage() {
  return (
    <div className="pt-12 pb-section-s md:pt-16">
      <Container>
        <LabJsonLd slug="flowpilot" />
        <div className="mb-10 grid grid-cols-4 gap-x-4 gap-y-6 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
          <div className="col-span-full flex flex-col gap-5 md:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <Label tone="default">Lab · 02</Label>
              <LabStatus status="SIMULATION" />
            </div>
            <Heading as="h1" size="display-l">
              FlowPilot
            </Heading>
          </div>
          <div className="col-span-full flex flex-col gap-4 md:col-span-4 md:col-start-9 md:self-end">
            <Text tone="muted">
              A workflow automation editor. Connect triggers, actions and conditions, then run them
              step by step. Every integration is simulated: nothing is sent, paid or shared.
            </Text>
            <TextLink
              href={`${routes.work}/flowpilot`}
              variant="quiet"
              className="self-start text-body-s"
            >
              Read how it was built
            </TextLink>
          </div>
        </div>
        <FlowPilotWorkspace />
      </Container>
    </div>
  );
}
