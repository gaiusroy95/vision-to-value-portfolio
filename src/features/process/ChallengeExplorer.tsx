"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { ButtonLink } from "@/components/ui/Button";
import { Label, Text } from "@/components/ui/Typography";
import { processCopy } from "@/content/process";
import { cn } from "@/lib/utils/cn";

import { type Challenge } from "./engine/challenges";

const copy = processCopy.challenges;

/**
 * Business challenge explorer (ADR 0012): choose a problem, see the relevant
 * capability, how it's usually approached, and examples from the portfolio.
 * Data comes from existing expertise and project content only.
 */
export function ChallengeExplorer({ challenges }: { challenges: Challenge[] }) {
  const [selectedId, setSelectedId] = useState(challenges[0]?.id ?? "");
  const selected = challenges.find((c) => c.id === selectedId) ?? challenges[0];
  const name = useId();
  const resultId = useId();
  if (!selected) return null;

  // Group problems by capability, in content order.
  const groups = challenges.reduce<{ title: string; items: Challenge[] }[]>((all, challenge) => {
    const group = all.find((g) => g.title === challenge.objective.title);
    if (group) group.items.push(challenge);
    else all.push({ title: challenge.objective.title, items: [challenge] });
    return all;
  }, []);

  return (
    <div className="grid grid-cols-4 gap-x-4 gap-y-10 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
      <fieldset className="col-span-full flex flex-col gap-6 md:col-span-5">
        <legend className="sr-only">{copy.label}</legend>
        {groups.map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <Label as="p">{group.title}</Label>
            <div className="flex flex-col">
              {group.items.map((challenge) => {
                const checked = challenge.id === selected.id;
                return (
                  <label
                    key={challenge.id}
                    className={cn(
                      "flex min-h-11 cursor-pointer gap-3 border-b border-border py-2 text-body-s transition-feedback has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
                      checked ? "text-fg" : "text-fg-muted is-hover:text-fg",
                    )}
                  >
                    <input
                      type="radio"
                      name={name}
                      value={challenge.id}
                      checked={checked}
                      aria-controls={resultId}
                      onChange={() => setSelectedId(challenge.id)}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1.5 size-2.5 shrink-0 border",
                        checked ? "border-fg bg-fg" : "border-border-control",
                      )}
                    />
                    <span>{challenge.problem}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </fieldset>

      <section
        id={resultId}
        aria-label={`Approach for: ${selected.problem}`}
        className="col-span-full flex flex-col gap-8 md:sticky md:top-28 md:col-span-6 md:col-start-7 md:self-start"
      >
        <div className="flex flex-col gap-3 border-t border-fg pt-5">
          <Label as="p">{copy.capability}</Label>
          <p className="font-display text-heading-l text-fg">
            <Link href={selected.objective.href} className="underline-offset-8 is-hover:underline">
              {selected.objective.title}
            </Link>
          </p>
          <Text tone="muted">{selected.objective.promise}</Text>
        </div>

        <div className="flex flex-col gap-3">
          <Label as="p">{copy.approaches}</Label>
          <dl className="flex flex-col gap-3">
            {selected.approaches.map((a) => (
              <div key={a.title} className="flex flex-col gap-0.5">
                <dt className="text-body-s font-medium text-fg">{a.title}</dt>
                <dd className="text-body-s text-fg-muted">{a.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col gap-3">
          <Label as="p">{copy.deliverables}</Label>
          <ul role="list" className="flex flex-wrap gap-2">
            {selected.deliverables.map((d) => (
              <li key={d} className="border border-border px-3 py-1 text-body-s text-fg-muted">
                {d}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <Label as="p">{copy.examples}</Label>
          {selected.examples.length === 0 ? (
            <Text size="body-s" tone="subtle">
              {copy.noExamples}
            </Text>
          ) : (
            <ul role="list" className="flex flex-col">
              {selected.examples.map((example) => (
                <li key={example.href} className="flex flex-col gap-1 border-b border-border py-3">
                  <Link
                    href={example.href}
                    className="text-body-s font-medium text-accent-signal underline-offset-4 is-hover:underline"
                  >
                    {example.name}
                    <span className="text-fg-subtle">
                      {example.kind === "lab" ? " · Lab" : " · Case study"}
                    </span>
                  </Link>
                  <span className="text-body-s text-fg-muted">{example.description}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col items-start gap-4">
          <Text size="body-s" tone="subtle">
            {copy.caveat}
          </Text>
          <ButtonLink href={selected.objective.contactHref} variant="secondary">
            {copy.cta}
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
