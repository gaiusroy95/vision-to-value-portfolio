/**
 * Data paths and text templates.
 *
 * Run data is a plain object. Steps read it through dotted paths
 * (`invoice.amount`) and text templates (`Hello {{trigger.name}}`).
 */

export type RunData = Record<string, unknown>;

const PATH = /^[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z0-9_]+)*$/;
const TOKEN = /\{\{\s*([^{}]*?)\s*\}\}/g;

export const isValidPath = (path: string) => PATH.test(path);

/** The first segment of a path: the namespace that produced it. */
export const pathRoot = (path: string) => path.split(".")[0] ?? "";

export function getPath(data: RunData, path: string): unknown {
  let current: unknown = data;
  for (const key of path.split(".")) {
    if (current === null || typeof current !== "object" || !Object.hasOwn(current, key)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

export type TemplateCheck = { ok: true; paths: string[] } | { ok: false; reason: string };

/** Static check of a template: balanced braces and well-formed paths. */
export function checkTemplate(template: string): TemplateCheck {
  const paths: string[] = [];
  for (const match of template.matchAll(TOKEN)) {
    const path = match[1] ?? "";
    if (!isValidPath(path)) return { ok: false, reason: `"{{${path}}}" is not a valid data path` };
    paths.push(path);
  }
  const stripped = template.replace(TOKEN, "");
  if (stripped.includes("{{") || stripped.includes("}}")) {
    return { ok: false, reason: "Unbalanced {{ }} in template" };
  }
  return { ok: true, paths };
}

export const formatValue = (value: unknown): string =>
  typeof value === "string"
    ? value
    : typeof value === "number" || typeof value === "boolean"
      ? String(value)
      : JSON.stringify(value);

export type Interpolation = { ok: true; text: string } | { ok: false; missing: string };

/** Replace {{path}} tokens with run data. Fails on the first missing value. */
export function interpolate(template: string, data: RunData): Interpolation {
  let missing: string | null = null;
  const text = template.replace(TOKEN, (_, raw: string) => {
    const value = getPath(data, raw.trim());
    if (value === undefined || value === null || value === "") {
      missing ??= raw.trim();
      return "";
    }
    return formatValue(value);
  });
  return missing ? { ok: false, missing } : { ok: true, text };
}

/** Deterministic short hash (FNV-1a, 32-bit) for simulated identifiers. */
export function hash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(-6);
}

/** j•••@example.com: logs never show a full address. */
export function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  return `${user.slice(0, 1)}•••@${domain}`;
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** Add whole days to an ISO date (UTC). Returns yyyy-mm-dd. */
export function addDays(isoDate: string, days: number): string | null {
  const time = Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(time)) return null;
  return new Date(time + days * 86_400_000).toISOString().slice(0, 10);
}
