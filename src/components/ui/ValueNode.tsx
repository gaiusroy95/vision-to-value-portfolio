import { cn } from "@/lib/utils/cn";

const sizes = {
  xs: "size-1.5",
  sm: "size-2",
  md: "size-3",
  lg: "size-4",
} as const;

interface ValueNodeProps {
  size?: keyof typeof sizes;
  className?: string;
}

/**
 * The solid lime square — the brand's scarcest mark (BRAND_STRATEGY §4.3).
 * Only for: outcomes, the primary CTA, the active nav item, the end of the Vector.
 * Decorative: always aria-hidden; pair with text that carries the meaning.
 */
export function ValueNode({ size = "sm", className }: ValueNodeProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block shrink-0 bg-accent-value", sizes[size], className)}
    />
  );
}
