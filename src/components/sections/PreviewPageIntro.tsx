import { type ReactNode } from "react";

import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { previewPageCopy } from "@/content/copy";
import { type RoutePath } from "@/config/navigation";
import { createPageMetadata } from "@/lib/metadata";

/**
 * Honest placeholder for a navigation destination whose content is still in
 * preparation (route status `preview`). States clearly that the page is in
 * progress; never fills the gap with invented content. noindex.
 */
export function PreviewPageIntro({ path, children }: { path: RoutePath; children?: ReactNode }) {
  const copy = previewPageCopy[path];
  if (!copy) return null;
  return (
    <Section aria-labelledby="page-title" className="pt-16 md:pt-24">
      <SectionHeading
        as="h1"
        id="page-title"
        size="display-l"
        index={copy.index}
        eyebrow={copy.eyebrow}
        title={copy.title}
        lede={copy.lede}
      />
      <div className="mt-12 grid grid-cols-4 gap-x-4 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full flex flex-col items-start gap-8 md:col-span-9 md:col-start-4">
          <StatusIndicator tone="neutral" label="In preparation" variant="badge" hollow />
          {children}
        </div>
      </div>
    </Section>
  );
}

export function previewPageMetadata(path: RoutePath) {
  const copy = previewPageCopy[path];
  return createPageMetadata({
    title: copy?.eyebrow,
    description: copy?.lede,
    path,
    noIndex: true,
  });
}
