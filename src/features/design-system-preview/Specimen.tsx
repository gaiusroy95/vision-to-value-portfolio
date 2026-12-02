import { type ReactNode } from "react";

import { Col, Grid } from "@/components/layout/Grid";
import { Divider } from "@/components/ui/Divider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Label } from "@/components/ui/Typography";
import { cn } from "@/lib/utils/cn";

export function PreviewSection({
  id,
  index,
  title,
  description,
  children,
}: {
  id: string;
  index: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} id={id} className="scroll-mt-8 py-section-s">
      <Divider className="mb-12" />
      <SectionHeading
        id={`${id}-title`}
        index={index}
        eyebrow="Design system"
        title={title}
        lede={description}
        size="heading-l"
      />
      <Grid className="mt-12">
        <Col area="main" className="flex min-w-0 flex-col gap-12">
          {children}
        </Col>
      </Grid>
    </section>
  );
}

/** A labelled specimen box. `surface="paper"` previews the inverse surface. */
export function Specimen({
  label,
  children,
  surface,
  className,
}: {
  label: string;
  children: ReactNode;
  surface?: "paper" | "raised";
  className?: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Label as="p">{label}</Label>
      <div
        data-surface={surface === "paper" ? "paper" : undefined}
        className={cn(
          "border border-border p-6 sm:p-8",
          surface === "raised" && "bg-surface-1",
          surface === "paper" && "bg-bg text-fg",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
