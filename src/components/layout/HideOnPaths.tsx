"use client";

import { usePathname } from "next/navigation";
import { type ReactNode } from "react";

/**
 * Hides server-rendered children on the given paths. Used by the footer so
 * pages that end with their own contact call to action ("/", "/contact")
 * don't repeat it (ADR 0014).
 */
export function HideOnPaths({
  paths,
  children,
}: {
  paths: readonly string[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  if (paths.includes(pathname)) return null;
  return <>{children}</>;
}
