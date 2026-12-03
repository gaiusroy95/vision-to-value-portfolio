import { type ComponentPropsWithoutRef } from "react";

import { Container } from "@/components/layout/Container";
import { cn } from "@/lib/utils/cn";

type SectionProps = {
  /** Vertical rhythm: `section` (80→160px) or `compact` (64→128px). */
  spacing?: "section" | "compact" | "none";
  /** Inverse ivory "Paper" surface for long-form reading. */
  surface?: "default" | "paper";
  container?: "page" | "wide" | "narrow" | "measure";
} & ComponentPropsWithoutRef<"section">;

/**
 * Page section with the system's vertical rhythm and container.
 * Pass `aria-labelledby` pointing at the SectionHeading id.
 */
export function Section({
  spacing = "section",
  surface = "default",
  container = "page",
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      data-surface={surface === "paper" ? "paper" : undefined}
      className={cn(
        spacing === "section" && "py-section",
        spacing === "compact" && "py-section-s",
        className,
      )}
      {...props}
    >
      <Container size={container}>{children}</Container>
    </section>
  );
}
