import { Section } from "@/components/layout/Section";
import { DraftMarker } from "@/components/ui/DraftMarker";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TagList } from "@/components/ui/Tag";
import { TextLink } from "@/components/ui/TextLink";
import { Label, Text } from "@/components/ui/Typography";
import { expertiseCopy, objectiveIndex, techGroups } from "@/content/expertise";
import { objectiveHref, resolveTechnologies, supportedObjectives } from "@/lib/content/expertise";
import { type TechGroup } from "@/types/content";

const copy = expertiseCopy.tech;

/**
 * One discipline as a ledger row: name · focus and scope · which outcomes it
 * serves · technologies (owner-verified only; drafts show in development).
 * No ratings, levels or percentages.
 */
export function TechGroupRow({ group, index }: { group: TechGroup; index: number }) {
  const technologies = resolveTechnologies(group);
  const supports = supportedObjectives(group);

  return (
    <li className="grid grid-cols-4 gap-x-4 gap-y-6 border-t border-border py-8 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
      <div className="col-span-full flex flex-col gap-3 md:col-span-3">
        <Label>{String(index + 1).padStart(2, "0")}</Label>
        <h3 className="font-display text-heading-m font-medium text-fg">{group.name}</h3>
      </div>

      <div className="col-span-full flex flex-col gap-3 sm:col-span-5 md:col-span-5">
        <Text>{group.focus}</Text>
        <p className="text-body-s text-fg-subtle">{group.scope.join(" · ")}</p>
      </div>

      <div className="col-span-full flex flex-col gap-6 sm:col-span-3 md:col-span-4">
        <div>
          <Label as="p" className="mb-3">
            {copy.supports}
          </Label>
          <ul role="list" className="flex flex-col gap-1.5">
            {supports.map((objective) => (
              <li key={objective.id} className="flex items-baseline gap-2 text-body-s">
                <span className="font-mono text-label text-fg-subtle">
                  {objectiveIndex(objective.id)}
                </span>
                <TextLink href={objectiveHref(objective.id)} variant="quiet">
                  {objective.title}
                </TextLink>
              </li>
            ))}
          </ul>
        </div>

        {technologies.visible && (
          <div>
            <Label as="p" className="mb-3">
              {copy.technologies}
            </Label>
            {technologies.isDraft ? (
              <DraftMarker label="Draft · verify" block>
                <TagList tags={technologies.value} />
              </DraftMarker>
            ) : (
              <TagList tags={technologies.value} />
            )}
          </div>
        )}
      </div>
    </li>
  );
}

/** Secondary technical expertise section on /expertise. */
export function TechExpertise() {
  return (
    <Section
      id="technical-expertise"
      aria-labelledby="technical-expertise-title"
      className="border-t border-border"
    >
      <SectionHeading
        id="technical-expertise-title"
        index={copy.index}
        eyebrow={copy.eyebrow}
        title={copy.title}
        lede={copy.lede}
      />
      <ol role="list" className="mt-16 border-b border-border">
        {techGroups.map((group, i) => (
          <TechGroupRow key={group.id} group={group} index={i} />
        ))}
      </ol>
    </Section>
  );
}
