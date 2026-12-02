import { type Field } from "@/types/content";

const isProduction = process.env.NODE_ENV === "production";

export function draft<T>(value: T, note?: string): Field<T> {
  return { value, status: "draft", note };
}

export function verified<T>(value: T): Field<T> {
  return { value, status: "verified" };
}

export type ResolvedField<T> =
  | { visible: true; value: T; isDraft: boolean }
  | { visible: false; value: undefined; isDraft: boolean };

/**
 * Decide whether a field may render.
 * - verified + non-empty → always visible
 * - draft + non-empty    → visible in development only (wrap in <DraftMarker>)
 * - empty (null / "" / []) → never visible
 */
export function resolveField<T>(field: Field<T>): ResolvedField<NonNullable<T>> {
  const isDraft = field.status === "draft";
  const { value } = field;
  const empty =
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "") ||
    (Array.isArray(value) && value.length === 0);

  if (empty || (isDraft && isProduction)) {
    return { visible: false, value: undefined, isDraft };
  }
  return { visible: true, value: value as NonNullable<T>, isDraft };
}

/** Production-safe accessor: returns the value only when verified and non-empty. */
export function verifiedValue<T>(field: Field<T>): NonNullable<T> | undefined {
  if (field.status !== "verified") return undefined;
  const resolved = resolveField(field);
  return resolved.visible ? resolved.value : undefined;
}

/** Lists every draft field in an object tree — used for the draft report. */
export function collectDrafts(node: unknown, path: string[] = []): string[] {
  if (!node || typeof node !== "object") return [];
  if (isField(node)) {
    return node.status === "draft"
      ? [`${path.join(".")}${node.note ? ` — ${node.note}` : ""}`]
      : [];
  }
  return Object.entries(node).flatMap(([key, child]) => collectDrafts(child, [...path, key]));
}

function isField(node: object): node is Field<unknown> {
  return "status" in node && "value" in node;
}
