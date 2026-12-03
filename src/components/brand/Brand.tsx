import Link from "next/link";

import { BrandMark } from "@/components/brand/BrandMark";
import { routes } from "@/config/navigation";
import { cn } from "@/lib/utils/cn";

/**
 * Wordmark — the transformation in type: "From Vision" is light and muted
 * (the idea), "to Value" is medium and bright (the result).
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display whitespace-nowrap", className)}>
      <span className="font-light text-fg-muted">From Vision</span>{" "}
      <span className="font-medium text-fg">to Value</span>
    </span>
  );
}

interface BrandLockupProps {
  /** Mark + wordmark (default) or mark only. */
  variant?: "full" | "mark";
  className?: string;
  /** Set when the current page is the home page. */
  current?: boolean;
  /**
   * Header use: below 360px the wordmark becomes screen-reader-only so the
   * header fits a 320px phone. The link keeps its accessible name.
   */
  compact?: boolean;
}

/** Home link used in the header and footer. */
export function BrandLockup({
  variant = "full",
  className,
  current = false,
  compact = false,
}: BrandLockupProps) {
  return (
    <Link
      href={routes.home}
      aria-current={current ? "page" : undefined}
      className={cn("group/brand inline-flex min-h-11 items-center gap-3 text-fg", className)}
    >
      <BrandMark
        className="w-8 transition-state group-is-hover/brand:-translate-y-px"
        title={variant === "mark" ? "From Vision to Value, home" : undefined}
      />
      {variant === "full" && (
        <Wordmark className={cn("text-body-s md:text-body", compact && "sr-only xs:not-sr-only")} />
      )}
    </Link>
  );
}
