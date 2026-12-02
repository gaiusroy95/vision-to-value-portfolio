import { type ComponentPropsWithoutRef, type ElementType } from "react";

import { cn } from "@/lib/utils/cn";

type RevealProps<T extends ElementType> = {
  as?: T;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

/**
 * Fidelity Reveal on scroll — pure CSS (scroll-driven animation), zero JS.
 * Unsupported browsers and reduced-motion users see the final state.
 * Use for section headings only; never for body copy or interactive controls.
 */
export function Reveal<T extends ElementType = "div">({ as, className, ...props }: RevealProps<T>) {
  const Component: ElementType = as ?? "div";
  return <Component className={cn("reveal", className)} {...props} />;
}
