import { availabilityCopy } from "@/content/copy";
import { profile } from "@/content/profile";
import { resolveField } from "@/lib/content/fields";
import { type Availability } from "@/types/content";

export interface ResolvedAvailability {
  status: Availability;
  tone: "live" | "warning" | "neutral";
  label: string;
  note?: string;
  /** Human-readable "as of" date, e.g. "Dec 2026". */
  asOf?: string;
  isDraft: boolean;
}

type AvailabilityInput = { status: Availability; asOf: string; note?: string } | null;

const monthYear = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * Availability is configured in src/content/profile.ts. Returns null when it
 * is unset, or draft in production, so the indicator simply doesn't render.
 */
export function resolveAvailability(
  field: { value: AvailabilityInput; status: "draft" | "verified" } = profile.availability,
): ResolvedAvailability | null {
  const resolved = resolveField(field);
  if (!resolved.visible) return null;
  const { status, asOf, note } = resolved.value;
  const copy = availabilityCopy[status];
  const date = asOf ? new Date(`${asOf}T00:00:00Z`) : undefined;
  return {
    status,
    tone: copy.tone,
    label: copy.label,
    note,
    asOf: date && !Number.isNaN(date.getTime()) ? monthYear.format(date) : undefined,
    isDraft: resolved.isDraft,
  };
}
