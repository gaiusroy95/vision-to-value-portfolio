import "server-only";

import { statSync } from "node:fs";
import path from "node:path";

/**
 * Does a configured file really exist under /public? Used so the résumé
 * button and the portrait render only when a genuine file is present.
 * Strict on purpose: allowlisted extensions, no "..", must stay inside
 * /public, must be a regular file. Runs at build or request time on the server.
 */
export interface PublicFile {
  href: string;
  bytes: number;
}

const SAFE = /^\/[A-Za-z0-9._/-]+$/;

export function publicFile(href: string, extensions: readonly string[]): PublicFile | null {
  if (!SAFE.test(href) || href.includes("..")) return null;
  if (!extensions.includes(path.extname(href).toLowerCase())) return null;
  const root = path.join(process.cwd(), "public");
  const full = path.join(root, href);
  if (!full.startsWith(root + path.sep)) return null;
  try {
    const stat = statSync(full);
    return stat.isFile() && stat.size > 0 ? { href, bytes: stat.size } : null;
  } catch {
    return null;
  }
}
