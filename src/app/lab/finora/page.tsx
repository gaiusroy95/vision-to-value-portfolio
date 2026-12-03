import { Container } from "@/components/layout/Container";
import { Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { FinoraApp } from "@/features/finora/FinoraApp";
import { LabIntro } from "@/features/lab/LabIntro";
import { createPageMetadata } from "@/lib/metadata";
import { LabJsonLd } from "@/features/lab/LabJsonLd";

export const metadata = createPageMetadata({
  title: "Finora · Personal finance demonstration",
  description:
    "A mobile-first personal finance app: synthetic transactions, spending categories, editable budgets and charts that compare spending with an even budget pace.",
  path: `${routes.lab}/finora`,
});

const TRY = [
  "Switch to October: dining out ran over budget.",
  "Open Budgets and change a limit; the overview recalculates.",
  "Filter transactions by category, direction or merchant.",
  "Move along the pace chart with the arrow keys, or open it as a table.",
];

export default function FinoraLabPage() {
  return (
    <div className="pt-12 pb-section-s md:pt-16">
      <LabIntro
        slug="finora"
        description="A mobile-first personal finance app: three months of invented transactions, spending by category, budgets you can edit and charts that show whether the month is on track."
      />
      <Container>
        <LabJsonLd slug="finora" />
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-center md:gap-16">
          <FinoraApp />
          <aside
            aria-labelledby="finora-try"
            className="flex flex-col gap-4 md:max-w-caption md:pt-4"
          >
            <h2 id="finora-try" className="font-mono text-label text-fg-subtle uppercase">
              Things to try
            </h2>
            <ul role="list" className="flex flex-col gap-3">
              {TRY.map((item) => (
                <li key={item} className="flex gap-3">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-fg-subtle" />
                  <Text size="body-s" tone="muted">
                    {item}
                  </Text>
                </li>
              ))}
            </ul>
            <Text size="body-s" tone="subtle">
              Sample data as of 20 November 2026. No bank is connected and nothing leaves the page.
            </Text>
          </aside>
        </div>
      </Container>
    </div>
  );
}
