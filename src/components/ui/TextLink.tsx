import Link from "next/link";
import { type ComponentPropsWithoutRef, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

const variants = {
  /** Blue signal link — default for links in running text. */
  signal:
    "text-accent-signal decoration-current/40 is-hover:text-accent-signal-hover is-hover:decoration-current",
  /** Ivory link — navigation lists, footers, metadata. */
  quiet: "text-fg decoration-border-strong is-hover:decoration-fg",
} as const;

export type TextLinkVariant = keyof typeof variants;

export function textLinkClasses(variant: TextLinkVariant = "signal", className?: string) {
  return cn(
    "underline decoration-1 underline-offset-4 transition-feedback",
    variants[variant],
    className,
  );
}

type TextLinkProps = Omit<ComponentPropsWithoutRef<typeof Link>, "children"> & {
  variant?: TextLinkVariant;
  /** External URL: adds a ↗ mark and an accessible "(external site)" suffix. */
  external?: boolean;
  children: ReactNode;
};

/**
 * Text link. Opens in the same tab by design — new tabs are avoided
 * (DESIGN_SYSTEM §7.4). Link text must make sense out of context.
 */
export function TextLink({
  variant = "signal",
  external = false,
  className,
  children,
  ...props
}: TextLinkProps) {
  return (
    <Link
      className={textLinkClasses(variant, className)}
      {...(external ? { rel: "noopener noreferrer" } : {})}
      {...props}
    >
      {children}
      {external && (
        <>
          <span aria-hidden="true" className="ml-1 inline-block no-underline">
            ↗
          </span>
          <span className="sr-only"> (external site)</span>
        </>
      )}
    </Link>
  );
}
