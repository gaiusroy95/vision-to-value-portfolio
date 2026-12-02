import { type ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/utils/cn";

const tones = {
  /** Default: capabilities, stack, sectors. */
  neutral: "border-border-strong text-fg-muted",
  /** Structure/technical emphasis. */
  signal: "border-accent-signal/50 text-accent-signal",
  /** Delivered/outcome emphasis. Use sparingly — lime is scarce. */
  value: "border-accent-value/50 text-accent-value",
} as const;

export type TagTone = keyof typeof tones;

type TagProps = { tone?: TagTone } & ComponentPropsWithoutRef<"span">;

/** Outline pill tag — mono, uppercase. Never filled, never interactive on its own. */
export function Tag({ tone = "neutral", className, ...props }: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-pill border px-2.5 py-1 font-mono text-label leading-none uppercase",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

/** A semantic list of tags. */
export function TagList({ tags, tone }: { tags: readonly string[]; tone?: TagTone }) {
  return (
    <ul className="flex flex-wrap gap-2" role="list">
      {tags.map((tag) => (
        <li key={tag}>
          <Tag tone={tone}>{tag}</Tag>
        </li>
      ))}
    </ul>
  );
}
