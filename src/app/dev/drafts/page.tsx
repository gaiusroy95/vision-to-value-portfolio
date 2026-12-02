import { notFound } from "next/navigation";

import { Container } from "@/components/layout/Container";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { profile } from "@/content/profile";
import { collectDrafts } from "@/lib/content/fields";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Draft report (dev)",
  path: "/dev/drafts",
  noIndex: true,
});

/** DEVELOPMENT-ONLY: every profile field still awaiting owner verification. */
export default function DraftReportPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const drafts = collectDrafts(profile);

  return (
    <Container className="py-16 md:py-24">
      <Label as="p">Development only</Label>
      <Heading as="h1" size="display-m" className="mt-6">
        Draft profile fields ({drafts.length})
      </Heading>
      <Text tone="muted" measure className="mt-4">
        Edit <code className="font-mono">src/content/profile.ts</code> to verify these. Draft values
        never render in production.
      </Text>
      <ul className="mt-10 flex flex-col gap-2 text-body-s" role="list">
        {drafts.map((entry) => (
          <li key={entry} className="border-b border-border pb-2">
            {entry}
          </li>
        ))}
      </ul>
    </Container>
  );
}
