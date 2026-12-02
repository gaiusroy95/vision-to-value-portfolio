import Link from "next/link";
import { type ComponentPropsWithoutRef, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "md" | "lg";

const base =
  "group/button inline-flex items-center justify-center gap-3 font-display font-medium whitespace-nowrap select-none transition-feedback is-disabled:cursor-not-allowed is-disabled:opacity-40";

const variants: Record<ButtonVariant, string> = {
  /** Lime + Value Node. One per view: the next valuable action. */
  primary:
    "bg-accent-value text-on-value is-hover:bg-accent-value-hover is-active:bg-accent-value-pressed",
  /** Ivory outline that resolves to a solid fill on hover. */
  secondary:
    "border border-fg text-fg is-hover:bg-fg is-hover:text-bg is-active:bg-fg-muted is-active:border-fg-muted is-active:text-bg",
  /** Text + arrow. For tertiary actions in running text and lists. */
  ghost: "text-fg is-active:text-fg-muted",
};

/** Ghost underline sits on the label only, so it never runs under the arrow. */
const ghostLabel =
  "underline decoration-border-strong decoration-1 underline-offset-8 transition-feedback group-is-hover/button:decoration-fg";

const sizes: Record<ButtonSize, string> = {
  md: "min-h-11 px-5 text-body-s",
  lg: "min-h-14 px-7 text-body",
};

const ghostSizes: Record<ButtonSize, string> = {
  md: "min-h-11 text-body-s",
  lg: "min-h-14 text-body",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  return cn(
    base,
    variants[variant],
    variant === "ghost" ? ghostSizes[size] : sizes[size],
    className,
  );
}

/** Trailing mark: Value Node (primary) or arrow (secondary/ghost). Moves on hover ("Node Lock"). */
function ButtonMark({ variant }: { variant: ButtonVariant }) {
  const move =
    "transition-state group-is-hover/button:translate-x-1 group-is-disabled/button:translate-x-0";
  if (variant === "primary") {
    return <span aria-hidden="true" className={cn("size-2 bg-on-value", move)} />;
  }
  return (
    <span aria-hidden="true" className={cn("font-sans", move)}>
      →
    </span>
  );
}

function ButtonContent({
  variant,
  plain,
  children,
}: {
  variant: ButtonVariant;
  plain: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <span className={variant === "ghost" ? ghostLabel : undefined}>{children}</span>
      {!plain && <ButtonMark variant={variant} />}
    </>
  );
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Hide the trailing Value Node / arrow. */
  plain?: boolean;
  children: ReactNode;
}

export type ButtonProps = CommonProps & ComponentPropsWithoutRef<"button">;

/** Action button. For navigation use `ButtonLink`. */
export function Button({
  variant = "primary",
  size = "md",
  plain = false,
  className,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={buttonClasses({ variant, size, className })} {...props}>
      <ButtonContent variant={variant} plain={plain}>
        {children}
      </ButtonContent>
    </button>
  );
}

export type ButtonLinkProps = CommonProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, "children"> & {
    /** Renders a non-interactive link-styled element (no href navigation). */
    disabled?: boolean;
  };

/** Navigation styled as a button. Uses next/link for internal routes. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  plain = false,
  disabled = false,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  const content = (
    <ButtonContent variant={variant} plain={plain}>
      {children}
    </ButtonContent>
  );

  if (disabled) {
    return (
      <span aria-disabled="true" className={buttonClasses({ variant, size, className })}>
        {content}
      </span>
    );
  }

  return (
    <Link className={buttonClasses({ variant, size, className })} {...props}>
      {content}
    </Link>
  );
}
