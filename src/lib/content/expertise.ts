import { objectives } from "@/content/expertise";
import { labExperiments } from "@/content/lab";
import { projects } from "@/content/projects";
import { routes } from "@/config/navigation";
import { resolveField } from "@/lib/content/fields";
import {
  type BusinessObjective,
  type LabExperimentMeta,
  type ObjectiveId,
  type ProjectMeta,
  type TechGroup,
} from "@/types/content";

/** In-page anchor for an objective on /expertise. */
export const objectiveHref = (id: ObjectiveId) => `${routes.expertise}#${id}`;

/** Contact link carrying the objective as intent (read by the enquiry form in Phase 6). */
export const objectiveContactHref = (id: ObjectiveId) => `${routes.contact}?intent=${id}`;

export interface RelatedWork {
  projects: ProjectMeta[];
  lab: LabExperimentMeta[];
}

/**
 * Evidence for an objective. Only verified projects and published Lab
 * experiments are returned. Never placeholders.
 */
export function resolveRelatedWork(objective: BusinessObjective): RelatedWork {
  return {
    projects: projects.filter(
      (project) =>
        project.status === "verified" &&
        (objective.relatedProjects.includes(project.slug) ||
          project.objectives.includes(objective.id)),
    ),
    lab: labExperiments.filter(
      (experiment) => experiment.published && objective.relatedLab.includes(experiment.slug),
    ),
  };
}

/** Technologies for a group: draft lists only appear in development. */
export const resolveTechnologies = (group: TechGroup) => resolveField(group.technologies);

/** Objectives a tech group supports, resolved to their data. */
export const supportedObjectives = (group: TechGroup) =>
  objectives.filter((objective) => group.supports.includes(objective.id));
