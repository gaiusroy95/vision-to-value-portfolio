import { type ReactNode } from "react";

import { Reveal } from "@/components/motion/Reveal";
import { Heading, type HeadingSize, Label, Text } from "@/components/ui/Typography";
import { cn } from "@/lib/utils/cn";

interface SectionHeadingProps {
  /** Mono index, e.g. "01". */
  index?: string;
  /** Mono eyebrow, e.g. "Capabilities" or a <StageLabel/>. */
  eyebrow?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  /** Id for `aria-labelledby` on the parent <section>. */
  id?: string;
  as?: "h1" | "h2" | "h3";
  size?: HeadingSize;
  /**
   * `rail`  — asymmetric: metadata in the left rail, title from column 4 (desktop).
   * `stack` — everything stacked, left-aligned.
   */
  layout?: "rail" | "stack";
  /** Scroll-linked Fidelity Reveal on the title (CSS only). */
  reveal?: boolean;
  className?: string;
}

export function SectionHeading({
  index,
  eyebrow,
  title,
  lede,
  id,
  as = "h2",
  size = "display-m",
  layout = "rail",
  reveal = false,
  className,
}: SectionHeadingProps) {
  const meta = (index || eyebrow) && (
    <div className="flex items-center gap-3">
      {index && <Label tone="default">{index}</Label>}
      {index && eyebrow && <span aria-hidden="true" className="h-px w-6 bg-border-strong" />}
      {eyebrow && (typeof eyebrow === "string" ? <Label>{eyebrow}</Label> : eyebrow)}
    </div>
  );

  const heading = (
    <Heading as={as} size={size} id={id}>
      {title}
    </Heading>
  );

  return (
    <header
      className={cn(
        layout === "rail"
          ? "grid grid-cols-4 gap-x-4 gap-y-6 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6"
          : "flex flex-col gap-6",
        className,
      )}
    >
      {meta && (
        <div className={cn(layout === "rail" && "col-span-full pt-2 md:col-span-3")}>{meta}</div>
      )}
      <div
        className={cn(
          "flex flex-col gap-6",
          layout === "rail" && "col-span-full md:col-span-9 md:col-start-4",
        )}
      >
        {reveal ? <Reveal>{heading}</Reveal> : heading}
        {lede && (
          <Text size="body-l" tone="muted" measure>
            {lede}
          </Text>
        )}
      </div>
    </header>
  );
}
