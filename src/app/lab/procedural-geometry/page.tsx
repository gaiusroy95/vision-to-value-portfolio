import { Container } from "@/components/layout/Container";
import { routes } from "@/config/navigation";
import { getExperiment } from "@/content/lab";
import { LazyGeometryLab } from "@/features/geometry/LazyGeometryLab";
import { ExperimentNotes } from "@/features/lab/ExperimentNotes";
import { ExperimentShell } from "@/features/lab/ExperimentShell";
import { LabIntro } from "@/features/lab/LabIntro";
import { createPageMetadata } from "@/lib/metadata";
import { LabJsonLd } from "@/features/lab/LabJsonLd";

export const metadata = createPageMetadata({
  title: "Procedural Geometry · Parametric shapes",
  description:
    "Parametric 3D shapes generated from equations, rotated with matrices and projected in perspective on a 2D canvas.",
  path: `${routes.lab}/procedural-geometry`,
});

export default function Page() {
  const notes = getExperiment("procedural-geometry")?.notes;
  return (
    <div className="pt-12 pb-section-s md:pt-16">
      <LabIntro
        slug="procedural-geometry"
        description="Generate a 3D shape from an equation, then reshape it with a few parameters and rotate it in perspective. No 3D library: just sampling, matrices and a canvas."
      />
      <Container>
        <LabJsonLd slug="procedural-geometry" />
        <ExperimentShell name="Procedural Geometry">
          <LazyGeometryLab />
        </ExperimentShell>
      </Container>
      {notes && <ExperimentNotes notes={notes} />}
    </div>
  );
}
