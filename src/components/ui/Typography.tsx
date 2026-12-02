import { type ComponentPropsWithoutRef, type ElementType, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/* ── Heading ─────────────────────────────────────────────────────────── */

export const headingSizes = {
  "display-xl": "text-display-xl font-medium",
  "display-l": "text-display-l font-medium",
  "display-m": "text-display-m font-medium",
  "heading-l": "text-heading-l font-medium",
  "heading-m": "text-heading-m font-medium",
} as const;

export type HeadingSize = keyof typeof headingSizes;
type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "p";

type HeadingProps = {
  /** Semantic level — independent from visual size. */
  as?: HeadingLevel;
  size?: HeadingSize;
} & ComponentPropsWithoutRef<"h2">;

/** Space Grotesk heading. Choose `as` for document outline, `size` for hierarchy. */
export function Heading({ as = "h2", size = "display-m", className, ...props }: HeadingProps) {
  const Component: ElementType = as;
  return (
    <Component className={cn("font-display text-fg", headingSizes[size], className)} {...props} />
  );
}

/* ── Transformation headline ─────────────────────────────────────────── */

/**
 * The idea → outcome device (BRAND_STRATEGY §4.4, ADR 0002).
 * `Idea`: light weight, muted — still loose. `Outcome`: medium, full ivory — resolved.
 * Max one transformation headline per page.
 */
export function Idea({ children }: { children: ReactNode }) {
  return <span className="font-light text-fg-muted">{children}</span>;
}

export function Outcome({ children }: { children: ReactNode }) {
  return <span className="font-medium text-fg">{children}</span>;
}

/* ── Text ────────────────────────────────────────────────────────────── */

const textSizes = {
  "body-l": "text-body-l",
  body: "text-body",
  "body-s": "text-body-s",
} as const;

const textTones = {
  default: "text-fg",
  muted: "text-fg-muted",
  subtle: "text-fg-subtle",
} as const;

type TextProps = {
  as?: "p" | "span" | "div";
  size?: keyof typeof textSizes;
  tone?: keyof typeof textTones;
  /** Constrain to a readable measure (68ch). */
  measure?: boolean;
} & ComponentPropsWithoutRef<"p">;

/** Inter body copy. */
export function Text({
  as = "p",
  size = "body",
  tone = "default",
  measure = false,
  className,
  ...props
}: TextProps) {
  const Component: ElementType = as;
  return (
    <Component
      className={cn(
        "font-sans",
        textSizes[size],
        textTones[tone],
        measure && "max-w-(--container-measure)",
        className,
      )}
      {...props}
    />
  );
}

/* ── Label (mono metadata) ───────────────────────────────────────────── */

type LabelProps = {
  as?: "span" | "p" | "dt" | "div";
  tone?: keyof typeof textTones;
} & ComponentPropsWithoutRef<"span">;

/** JetBrains Mono uppercase metadata: stage codes, indices, dates, specs. */
export function Label({ as = "span", tone = "subtle", className, ...props }: LabelProps) {
  const Component: ElementType = as;
  return (
    <Component
      className={cn("font-mono text-label uppercase", textTones[tone], className)}
      {...props}
    />
  );
}
