import { type ComponentPropsWithoutRef, type ElementType } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Responsive grid (DESIGN_SYSTEM §4.2):
 *   base 4 cols / 16px · sm 8 cols / 20px · md+ 12 cols / 24px.
 */
export const gridClasses =
  "grid grid-cols-4 gap-x-4 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6";

type GridProps = { as?: ElementType } & ComponentPropsWithoutRef<"div">;

export function Grid({ as = "div", className, ...props }: GridProps) {
  const Component: ElementType = as;
  return <Component className={cn(gridClasses, className)} {...props} />;
}

/**
 * Column areas for the named composition patterns (DESIGN_SYSTEM §4.3).
 * Every area is full-width below `md` (single column on phones/tablets,
 * except `split-*` which pairs on tablets).
 *
 *   rail-content  →  rail + content
 *   offset-hero   →  title + aside
 *   split-uneven  →  split-start + split-end
 *   marginalia    →  text + notes
 *   full-bleed    →  full
 */
export const colAreas = {
  full: "col-span-full",
  rail: "col-span-full md:col-span-3",
  content: "col-span-full md:col-span-7 md:col-start-5",
  title: "col-span-full md:col-span-9",
  /** Columns 4–12: aligns with SectionHeading titles in the `rail` layout. */
  main: "col-span-full md:col-span-9 md:col-start-4",
  aside: "col-span-full md:col-span-3 md:col-start-10",
  "split-start": "col-span-full sm:col-span-4 md:col-span-5",
  "split-end": "col-span-full sm:col-span-4 md:col-span-6 md:col-start-7",
  text: "col-span-full md:col-span-7 md:col-start-4",
  notes: "col-span-full md:col-span-2 md:col-start-11",
} as const;

export type ColArea = keyof typeof colAreas;

type ColProps = { area: ColArea; as?: ElementType } & ComponentPropsWithoutRef<"div">;

export function Col({ area, as = "div", className, ...props }: ColProps) {
  const Component: ElementType = as;
  return <Component className={cn(colAreas[area], className)} {...props} />;
}
