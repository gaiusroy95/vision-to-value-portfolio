"use client";

import Link from "next/link";
import { type KeyboardEvent, useId, useRef, useState } from "react";

import { StageGlyph } from "@/components/ui/Stage";
import { Label, Text } from "@/components/ui/Typography";
import { processCopy, type ProcessStage, processStages } from "@/content/process";
import { cn } from "@/lib/utils/cn";

import { ResolutionVisual } from "./ResolutionVisual";

const copy = processCopy.explorer;

function Points({ items }: { items: readonly string[] }) {
  return (
    <ul role="list" className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-body-s text-fg-muted">
          <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-fg-subtle" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The five stages as an ARIA tablist with the "Resolution" visualisation
 * (ADR 0012). `compact` (homepage): summary and deliverables. `full`
 * (/approach): activities, deliverables, decisions, gate and real examples.
 */
export function StageExplorer({ variant = "full" }: { variant?: "compact" | "full" }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const stage = processStages[active]!;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = processStages.length - 1;
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? (index + 1) % processStages.length
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? (index - 1 + processStages.length) % processStages.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="flex flex-col gap-10">
      <div
        role="tablist"
        aria-label={copy.tabsLabel}
        className="grid grid-cols-1 border-t border-border sm:grid-cols-5"
      >
        {processStages.map((s, i) => {
          const selected = i === active;
          return (
            <button
              key={s.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${s.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "group/tab relative flex min-h-14 items-center gap-3 border-b border-border py-4 text-left transition-feedback sm:flex-col sm:items-start sm:gap-2 sm:border-b-0 sm:py-5 sm:pr-4",
                selected ? "text-fg" : "text-fg-subtle is-hover:text-fg-muted",
              )}
            >
              {/* Active rule: a short hairline, the same idea as the nav rule. */}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-0 left-0 hidden h-0.5 w-full origin-left bg-fg transition-state motion-reduce:transition-none sm:block",
                  selected ? "scale-x-100" : "scale-x-0",
                )}
              />
              <span className="flex items-center gap-3">
                <span className="font-mono text-label">{s.index}</span>
                <StageGlyph stage={s.fidelity} className={cn(!selected && "opacity-60")} />
              </span>
              <span className="font-display text-heading-m">{s.name}</span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-tab-${stage.id}`}
        className="grid grid-cols-4 gap-x-4 gap-y-10 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6"
      >
        <div className="col-span-full md:col-span-6">
          <ResolutionVisual stage={stage.id} className="border border-border bg-surface-1" />
        </div>
        <div className="col-span-full flex flex-col gap-6 md:col-span-5 md:col-start-8">
          <div className="flex flex-col gap-3">
            <Label>
              {stage.index} · {stage.fidelity}
            </Label>
            <p className="font-display text-heading-l text-fg">{stage.summary}</p>
          </div>
          {variant === "compact" ? (
            <div className="flex flex-col gap-3">
              <Label as="p">{copy.deliverables}</Label>
              <Points items={stage.deliverables} />
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3">
                <Label as="p">{copy.activities}</Label>
                <Points items={stage.activities} />
              </div>
              <p className="border-l-2 border-border-strong pl-4 text-body-s text-fg-muted">
                <span className="font-mono text-label text-fg-subtle uppercase">{copy.gate}: </span>
                {stage.gate}
              </p>
            </>
          )}
        </div>

        {variant === "full" && <StageDetails stage={stage} />}
      </div>
    </div>
  );
}

function StageDetails({ stage }: { stage: ProcessStage }) {
  return (
    <>
      <div className="col-span-full flex flex-col gap-3 sm:col-span-4 md:col-span-4">
        <Label as="p">{copy.deliverables}</Label>
        <Points items={stage.deliverables} />
      </div>
      <div className="col-span-full flex flex-col gap-3 sm:col-span-4 md:col-span-4">
        <Label as="p">{copy.decisions}</Label>
        <Points items={stage.decisions} />
        <Text size="body-s" tone="subtle">
          {copy.caseStudy} {stage.caseStudySection}.
        </Text>
      </div>
      <div className="col-span-full flex flex-col gap-4 md:col-span-4">
        <div className="flex flex-col gap-1">
          <Label as="p">{copy.examples}</Label>
          <Text size="body-s" tone="subtle">
            {copy.examplesNote}
          </Text>
        </div>
        <ul role="list" className="flex flex-col gap-5">
          {stage.examples.map((example) => (
            <li key={example.title} className="flex flex-col gap-2 border-t border-border pt-3">
              <Link
                href={example.href}
                className="text-body-s font-medium text-fg underline decoration-border-strong underline-offset-4 transition-feedback is-hover:decoration-fg"
              >
                {example.title}
              </Link>
              <p className="text-body-s text-fg-muted">{example.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
