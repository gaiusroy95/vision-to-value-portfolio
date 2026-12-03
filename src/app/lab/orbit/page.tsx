import { Container } from "@/components/layout/Container";
import { routes } from "@/config/navigation";
import { LabIntro } from "@/features/lab/LabIntro";
import { OrbitDashboard } from "@/features/orbit/OrbitDashboard";
import { createPageMetadata } from "@/lib/metadata";
import { LabJsonLd } from "@/features/lab/LabJsonLd";

export const metadata = createPageMetadata({
  title: "Orbit · Business dashboard demonstration",
  description:
    "A lightweight sales and customer dashboard: synthetic accounts, a deal pipeline, filters, analytics and charts, with customer details you can update.",
  path: `${routes.lab}/orbit`,
});

export default function OrbitLabPage() {
  return (
    <div className="pt-12 pb-section-s md:pt-16">
      <LabIntro
        slug="orbit"
        description="A lightweight business dashboard: filter 24 synthetic accounts, read the pipeline and won revenue, open a customer and move their deals. Every figure recalculates as you go."
      />
      <Container>
        <LabJsonLd slug="orbit" />
        <OrbitDashboard />
      </Container>
    </div>
  );
}
