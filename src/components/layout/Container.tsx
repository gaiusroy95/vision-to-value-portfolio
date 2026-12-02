import { type ComponentPropsWithoutRef, type ElementType } from "react";

import { cn } from "@/lib/utils/cn";

const widths = {
  page: "max-w-(--container-page)",
  wide: "max-w-(--container-wide)",
  narrow: "max-w-(--container-narrow)",
  measure: "max-w-(--container-measure)",
} as const;

type ContainerProps = {
  as?: ElementType;
  size?: keyof typeof widths;
  /** Apply the responsive page gutter (20 → 48px). Default true. */
  gutter?: boolean;
} & ComponentPropsWithoutRef<"div">;

/** Centered width constraint with the fluid page gutter. */
export function Container({
  as = "div",
  size = "page",
  gutter = true,
  className,
  ...props
}: ContainerProps) {
  const Component: ElementType = as;
  return (
    <Component
      className={cn("mx-auto w-full", widths[size], gutter && "px-gutter", className)}
      {...props}
    />
  );
}
