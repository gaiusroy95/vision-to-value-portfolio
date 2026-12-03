"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { BrandLockup } from "@/components/brand/Brand";
import { Container } from "@/components/layout/Container";
import {
  AvailabilityIndicator,
  EmailLink,
  ProfessionalLinks,
} from "@/components/layout/ProfileMeta";
import { useHeaderScroll } from "@/components/layout/useHeaderScroll";
import { ValueNode } from "@/components/ui/ValueNode";
import { footerCopy, navCopy } from "@/content/copy";
import { isActivePath, type NavItem, routes } from "@/config/navigation";
import { type ResolvedAvailability } from "@/lib/content/availability";
import { type ResolvedLink } from "@/lib/content/links";
import { cn } from "@/lib/utils/cn";

const indexOf = (i: number) => String(i).padStart(2, "0");

/* ── Header frame: sticky, hairline on scroll, tucks away while reading ── */

export function HeaderFrame({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { scrolled, hidden } = useHeaderScroll(ref);
  return (
    <header
      ref={ref}
      id="top"
      data-scrolled={scrolled}
      data-hidden={hidden}
      className="sticky top-0 z-40 border-b border-transparent bg-bg transition-chrome data-[hidden=true]:-translate-y-full data-[hidden=true]:focus-within:translate-y-0 data-[scrolled=true]:border-border"
    >
      {children}
    </header>
  );
}

/* ── Brand lockup with current-page state ─────────────────────────────── */

export function HeaderBrand() {
  const pathname = usePathname();
  return <BrandLockup compact current={pathname === routes.home} />;
}

/* ── Desktop navigation (md+) ─────────────────────────────────────────── */

export function DesktopNav({ items, pathname }: { items: readonly NavItem[]; pathname?: string }) {
  const contactIndex = items.findIndex((item) => item.href === routes.contact);
  return (
    <nav aria-label={navCopy.primaryLabel} className="hidden md:block">
      <ul className="flex items-center gap-7" role="list">
        {items.map((item, i) => {
          const active = pathname ? isActivePath(pathname, item.href) : false;
          return (
            <li key={item.href} className={cn(i === contactIndex && "border-l border-border pl-7")}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group/nav relative inline-flex min-h-11 items-center gap-2 text-body-s transition-feedback",
                  active ? "text-fg" : "text-fg-muted is-hover:text-fg",
                )}
              >
                {/* Index number resolves into the Value Node on the current page. */}
                <span aria-hidden="true" className="inline-flex w-4 justify-start">
                  {active ? (
                    <ValueNode size="xs" className="motion-safe:animate-node-lock" />
                  ) : (
                    <span className="font-mono text-label text-fg-subtle">{indexOf(i)}</span>
                  )}
                </span>
                <span className="relative">
                  {item.label}
                  {/* Hover rule: draws left → right. */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -bottom-1 left-0 h-px w-full origin-left bg-current transition-state",
                      active ? "scale-x-0" : "scale-x-0 group-is-hover/nav:scale-x-100",
                    )}
                  />
                </span>
                {item.href === routes.contact && (
                  <span
                    aria-hidden="true"
                    className="transition-state group-is-hover/nav:translate-x-1"
                  >
                    →
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** DesktopNav bound to the current pathname. Wrap in <Suspense> (cacheComponents). */
export function ActiveDesktopNav({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();
  return <DesktopNav items={items} pathname={pathname} />;
}

/* ── Mobile menu (< md): full-screen native <dialog> ──────────────────── */

interface MobileMenuProps {
  items: readonly NavItem[];
  availability: ResolvedAvailability | null;
  email?: string;
  emailHref?: string;
  links: readonly ResolvedLink[];
}

/**
 * Accessible by construction: `showModal()` gives a focus trap, Escape to
 * close, an inert background and focus return to the trigger.
 */
export function MobileMenu({ items, availability, email, emailHref, links }: MobileMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const dialogId = useId();
  const linksHeadingId = useId();

  const close = () => dialogRef.current?.close();

  // Close on navigation, and when the viewport grows into the desktop layout.
  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onChange = () => desktop.matches && dialogRef.current?.close();
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={() => {
          dialogRef.current?.showModal();
          // Start on Close, not the brand link: the first decision is "stay or leave".
          closeRef.current?.focus();
          setOpen(true);
        }}
        className="group/menu inline-flex min-h-11 items-center gap-3 font-mono text-label text-fg uppercase md:hidden"
      >
        {navCopy.menuOpen}
        <MenuIcon />
      </button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        data-site-menu=""
        aria-label={navCopy.menuDialogLabel}
        onClose={() => setOpen(false)}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-bg p-0 text-fg backdrop:bg-bg open:motion-safe:animate-menu-reveal"
      >
        <div className="flex min-h-full flex-col">
          <Container className="flex h-16 items-center justify-between border-b border-border">
            <BrandLockup compact current={pathname === routes.home} />
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              className="inline-flex min-h-11 items-center gap-3 font-mono text-label text-fg uppercase"
            >
              {navCopy.menuClose}
              <CloseIcon />
            </button>
          </Container>

          <Container className="flex flex-1 flex-col justify-between gap-12 py-10">
            <nav aria-label={navCopy.primaryLabel}>
              <ul className="flex flex-col" role="list">
                {items.map((item, i) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <li
                      key={item.href}
                      style={{ "--stagger": i } as CSSProperties}
                      className="border-b border-border motion-safe:stagger-reveal"
                    >
                      <Link
                        href={item.href}
                        onClick={close}
                        aria-current={active ? "page" : undefined}
                        className="group/item flex min-h-16 items-center gap-4 py-3"
                      >
                        <span aria-hidden="true" className="inline-flex w-6 shrink-0">
                          {active ? (
                            <ValueNode size="sm" />
                          ) : (
                            <span className="font-mono text-label text-fg-subtle">
                              {indexOf(i)}
                            </span>
                          )}
                        </span>
                        <span
                          className={cn(
                            "font-display text-display-m font-medium transition-feedback",
                            active ? "text-fg" : "text-fg-muted group-is-hover/item:text-fg",
                          )}
                        >
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="ml-auto hidden text-right text-body-s text-fg-subtle sm:block">
                            {item.description}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div
              style={{ "--stagger": items.length } as CSSProperties}
              className="flex flex-col gap-8 motion-safe:stagger-reveal sm:flex-row sm:items-end sm:justify-between"
            >
              <div className="flex flex-col gap-4">
                <AvailabilityIndicator availability={availability} />
                <EmailLink href={emailHref} email={email} label={footerCopy.emailLabel} />
              </div>
              <ProfessionalLinks
                links={links}
                heading={footerCopy.elsewhereHeading}
                headingId={linksHeadingId}
              />
            </div>
          </Container>
        </div>
      </dialog>
    </>
  );
}

function MenuIcon() {
  return (
    <span aria-hidden="true" className="flex w-5 flex-col items-end gap-1.5">
      <span className="h-px w-5 bg-current" />
      <span className="h-px w-5 origin-right scale-x-60 bg-current transition-state group-is-hover/menu:scale-x-100" />
    </span>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none">
      <path d="M2 2 L14 14 M14 2 L2 14" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

/** Static mobile-menu trigger rendered while the pathname resolves (Suspense fallback). */
export function MenuTriggerFallback() {
  return (
    <span className="inline-flex min-h-11 items-center gap-3 font-mono text-label text-fg uppercase md:hidden">
      {navCopy.menuOpen}
      <MenuIcon />
    </span>
  );
}
