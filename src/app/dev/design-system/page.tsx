import { Suspense } from "react";

import { notFound } from "next/navigation";

import { BrandLockup, BrandMark, Wordmark } from "@/components/brand";
import {
  AvailabilityIndicator,
  Col,
  Container,
  Grid,
  ProfessionalLinks,
} from "@/components/layout";
import { DesktopNav } from "@/components/layout/Navigation";
import { ObjectiveIndex } from "@/components/sections/expertise/ObjectiveIndex";
import { TechGroupRow } from "@/components/sections/expertise/TechExpertise";
import { CategoryFilter } from "@/components/sections/work/CategoryFilter";
import { ProjectBadges } from "@/components/sections/work/ProjectBadges";
import { ProjectPreview } from "@/components/sections/work/ProjectPreview";
import { projects } from "@/content/projects";
import { objectives, techGroups } from "@/content/expertise";
import { COMPACT_LAYOUT, DESKTOP_LAYOUT } from "@/features/hero/geometry";
import { HeroProvider, HeroStageCaption } from "@/features/hero/HeroArt";
import { HeroArtStatic } from "@/features/hero/HeroArtStatic";
import { Reveal } from "@/components/motion/Reveal";
import {
  Button,
  ButtonLink,
  type ButtonVariant,
  Divider,
  Heading,
  type HeadingSize,
  Idea,
  Label,
  LabStatus,
  Outcome,
  SectionHeading,
  StageGlyph,
  StageLabel,
  StatusIndicator,
  type StatusTone,
  Tag,
  TagList,
  Text,
  TextLink,
  ValueNode,
  Vector,
} from "@/components/ui";
import { CareerTimeline } from "@/components/sections/about/CareerTimeline";
import { ChartSpecimens } from "@/features/design-system-preview/charts";
import { ContactSection } from "@/components/sections/home/ContactSection";
import { ContactForm } from "@/features/contact/ContactForm";
import { MotionLab, ReducedMotionStatus, Swatch } from "@/features/design-system-preview/client";
import { PreviewSection, Specimen } from "@/features/design-system-preview/Specimen";
import { linkable, primaryNav } from "@/config/navigation";
import { resolveAvailability } from "@/lib/content/availability";
import { verified } from "@/lib/content/fields";
import { isValidDestination, resolveProfessionalLinks } from "@/lib/content/links";
import { createPageMetadata } from "@/lib/metadata";
import { type Field, type LabStatusLabel, type ProfileLink, type Stage } from "@/types/content";

export const metadata = createPageMetadata({
  title: "Design system (dev)",
  path: "/dev/design-system",
  noIndex: true,
});

/* ── Specimen data (names only — values are read live from CSS) ─────────── */

const rawPalette = [
  {
    group: "Obsidian & graphite",
    tokens: [
      ["--color-obsidian-950", "Page background · brand obsidian"],
      ["--color-obsidian-900", "Raised surface"],
      ["--color-graphite-800", "Secondary surface · brand graphite"],
      ["--color-graphite-700", "Hairline border"],
      ["--color-graphite-600", "Strong border"],
      ["--color-graphite-500", "Control border (≥ 3:1)"],
    ],
  },
  {
    group: "Ivory",
    tokens: [
      ["--color-ivory-100", "Primary text · brand ivory"],
      ["--color-ivory-200", "Paper raised surface"],
      ["--color-ivory-300", "Secondary text"],
      ["--color-ivory-500", "Tertiary text / metadata"],
      ["--color-ink-700", "Muted text on paper"],
    ],
  },
  {
    group: "Accents & feedback",
    tokens: [
      ["--color-lime-300", "Value · hover"],
      ["--color-lime-400", "Value · brand lime"],
      ["--color-lime-600", "Value · pressed"],
      ["--color-blue-300", "Signal · hover"],
      ["--color-blue-400", "Signal · brand blue"],
      ["--color-blue-700", "Signal on paper"],
      ["--color-coral-400", "Danger"],
      ["--color-amber-400", "Warning / draft"],
    ],
  },
] as const;

const semanticBackgrounds = [
  ["--bg", "Page background"],
  ["--surface-1", "Raised surface"],
  ["--surface-2", "Secondary surface"],
  ["--border", "Hairline"],
  ["--border-strong", "Strong border"],
  ["--border-control", "Form & control borders"],
] as const;

const semanticForegrounds = [
  ["--fg", "Primary text"],
  ["--fg-muted", "Secondary text"],
  ["--fg-subtle", "Metadata"],
  ["--accent-value", "Value: Value Node, primary CTA, active"],
  ["--accent-signal", "Signal: links, focus, interaction"],
  ["--status-live", "Status · live"],
  ["--status-info", "Status · info"],
  ["--status-warning", "Status · warning"],
  ["--status-danger", "Status · danger"],
  ["--status-neutral", "Status · neutral"],
] as const;

const typeScale: {
  size: HeadingSize | "body-l" | "body" | "body-s" | "label" | "code";
  range: string;
  family: string;
  sample: string;
}[] = [
  {
    size: "display-xl",
    range: "48 → 128px",
    family: "Space Grotesk 500",
    sample: "Ideas, resolved.",
  },
  { size: "display-l", range: "40 → 88px", family: "Space Grotesk 500", sample: "Working proof." },
  { size: "display-m", range: "32 → 56px", family: "Space Grotesk 500", sample: "What I build." },
  {
    size: "heading-l",
    range: "24 → 32px",
    family: "Space Grotesk 500",
    sample: "Intelligent agents & automation",
  },
  {
    size: "heading-m",
    range: "20 → 24px",
    family: "Space Grotesk 500",
    sample: "Database architecture",
  },
  {
    size: "body-l",
    range: "18 → 21px",
    family: "Inter 400",
    sample: "I turn business problems and ideas into reliable, intelligent digital products.",
  },
  {
    size: "body",
    range: "16 → 18px",
    family: "Inter 400",
    sample:
      "Plain-language summary first, technical depth behind progressive disclosure. Every capability claim links to something a visitor can inspect, use, or read in depth.",
  },
  {
    size: "body-s",
    range: "14 → 15px",
    family: "Inter 400",
    sample: "Captions, metadata rows and secondary details.",
  },
  {
    size: "label",
    range: "12 → 13px",
    family: "JetBrains Mono 500 · uppercase",
    sample: "F2 · Build · 2026",
  },
  {
    size: "code",
    range: "14 → 15px",
    family: "JetBrains Mono 400",
    sample: "const value = resolve(vision);",
  },
];

const spacingSteps = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 24, 32, 48] as const;
const spacingWidth: Record<(typeof spacingSteps)[number], string> = {
  1: "w-1",
  2: "w-2",
  3: "w-3",
  4: "w-4",
  5: "w-5",
  6: "w-6",
  8: "w-8",
  10: "w-10",
  12: "w-12",
  16: "w-16",
  24: "w-24",
  32: "w-32",
  48: "w-48",
};

const buttonStates = [
  { label: "Default", force: undefined, disabled: false },
  { label: "Hover", force: "hover", disabled: false },
  { label: "Active", force: "active", disabled: false },
  { label: "Focus", force: "focus", disabled: false },
  { label: "Disabled", force: undefined, disabled: true },
] as const;

const buttonVariants: { variant: ButtonVariant; label: string }[] = [
  { variant: "primary", label: "Start a project" },
  { variant: "secondary", label: "See the work" },
  { variant: "ghost", label: "Try the Lab" },
];

const stages: Stage[] = ["F0", "F1", "F2", "F3"];
const statusTones: StatusTone[] = ["live", "info", "warning", "danger", "neutral"];
const labStatuses: LabStatusLabel[] = ["LIVE AI", "LIVE", "SIMULATION", "SAMPLE DATA"];

const sections = [
  ["color", "Color"],
  ["typography", "Typography"],
  ["space", "Spacing"],
  ["shape", "Borders & radius"],
  ["layout", "Layout & grid"],
  ["focus", "Focus"],
  ["buttons", "Buttons"],
  ["links", "Links"],
  ["headings", "Section headings"],
  ["labels", "Labels & tags"],
  ["dividers", "Dividers"],
  ["status", "Status"],
  ["primitives", "Primitives"],
  ["motion", "Motion"],
  ["brand", "Brand mark"],
  ["navigation", "Navigation"],
  ["hero-art", "Hero artwork"],
  ["expertise", "Expertise"],
  ["work", "Work"],
] as const;

/** Preview-only: one existing record shown in each kind/status combination (never published). */
const previewProjects = [
  { ...projects[1]!, kind: "demonstration" as const, status: "planned" as const },
  { ...projects[1]!, kind: "open-source" as const, status: "in-progress" as const },
  { ...projects[1]!, kind: "commercial" as const, status: "completed" as const },
];

/** Preview-only sample input — demonstrates filtering. Never real profile data. */
const sampleLinks: Field<ProfileLink>[] = [
  verified({
    platform: "github",
    label: "GitHub",
    href: "https://github.com/vision-to-value-sample",
  }),
  verified({ platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com/in/your-name" }),
  verified({ platform: "website", label: "Website", href: "http://insecure.example" }),
  verified({ platform: "x", label: "X", href: "https://example.com/profile" }),
  verified({ platform: "other", label: "Broken", href: "not a url" }),
];

/**
 * DEVELOPMENT-ONLY design-system preview. Returns 404 in production builds.
 * Every specimen uses the real components and live CSS tokens.
 */
export default function DesignSystemPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <Container className="pb-section">
      {/* ── Header ───────────────────────────────────────────────── */}
      <header className="flex flex-col gap-10 pt-16 pb-12 md:pt-24">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <StatusIndicator tone="warning" label="Development only" variant="badge" />
          <BreakpointIndicator />
          <ReducedMotionStatus />
        </div>
        <Heading as="h1" size="display-l">
          <Idea>A palette and a typeface</Idea> <Outcome>become a system.</Outcome>
        </Heading>
        <Text size="body-l" tone="muted" measure>
          Every token, component and interaction state of the Resolution design system, rendered
          with production components. Values are read live from CSS, so this page cannot drift from
          the implementation.
        </Text>
        <nav aria-label="Design system sections">
          <ul className="flex flex-wrap gap-x-5 gap-y-2" role="list">
            {sections.map(([id, label]) => (
              <li key={id}>
                <TextLink href={`#${id}`} variant="quiet" className="text-body-s">
                  {label}
                </TextLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* ── Color ────────────────────────────────────────────────── */}
      <PreviewSection
        id="color"
        index="01"
        title="Color"
        description="Obsidian and graphite carry structure, ivory carries content. Lime means value, blue means signal. Together the accents stay under 5% of any viewport."
      >
        {rawPalette.map(({ group, tokens }) => (
          <Specimen key={group} label={`Palette · ${group}`}>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4">
              {tokens.map(([token, role]) => (
                <Swatch key={token} token={token} role={role} />
              ))}
            </div>
          </Specimen>
        ))}
        <Specimen label="Semantic · surfaces & borders (contrast vs --fg)">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            {semanticBackgrounds.map(([token, role]) => (
              <Swatch key={token} token={token} role={role} against="fg" />
            ))}
          </div>
        </Specimen>
        <Specimen label="Semantic · foregrounds & accents (contrast vs --bg)">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-5">
            {semanticForegrounds.map(([token, role]) => (
              <Swatch key={token} token={token} role={role} />
            ))}
          </div>
        </Specimen>
        <Specimen label="Semantic · Paper surface (data-surface=paper)" surface="paper">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-5">
            {semanticForegrounds.map(([token, role]) => (
              <Swatch key={token} token={token} role={role} />
            ))}
          </div>
        </Specimen>
      </PreviewSection>

      {/* ── Typography ───────────────────────────────────────────── */}
      <PreviewSection
        id="typography"
        index="02"
        title="Typography"
        description="Space Grotesk for expressive headings, Inter for reading, JetBrains Mono for technical metadata. Every size is fluid between 360px and 1440px viewports."
      >
        <Specimen label="Families">
          <div className="grid gap-8 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <span className="font-display text-display-m font-medium">Aa</span>
              <Label>Space Grotesk · display & headings</Label>
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-sans text-display-m">Aa</span>
              <Label>Inter · body & UI</Label>
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-mono text-display-m">Aa</span>
              <Label>JetBrains Mono · metadata & code</Label>
            </div>
          </div>
        </Specimen>

        <Specimen label="Fluid scale">
          <dl className="flex flex-col">
            {typeScale.map(({ size, range, family, sample }) => (
              <div
                key={size}
                className="grid grid-cols-4 gap-4 border-b border-border py-6 last:border-b-0 sm:grid-cols-8 md:grid-cols-12"
              >
                <dt className="col-span-full flex flex-col gap-1 sm:col-span-2 md:col-span-3">
                  <code className="font-mono text-label text-fg">text-{size}</code>
                  <Label>{range}</Label>
                  <Label>{family}</Label>
                </dt>
                <dd className="col-span-full min-w-0 break-words sm:col-span-6 md:col-span-9">
                  <TypeSample size={size}>{sample}</TypeSample>
                </dd>
              </div>
            ))}
          </dl>
        </Specimen>

        <Specimen label="Transformation headline · Idea → Outcome (max once per page)">
          <Heading as="p" size="display-l">
            <Idea>A rough idea</Idea> <Outcome>becomes a running product.</Outcome>
          </Heading>
        </Specimen>
      </PreviewSection>

      {/* ── Spacing ──────────────────────────────────────────────── */}
      <PreviewSection
        id="space"
        index="03"
        title="Spacing"
        description="A 4px base. Only these steps are used, plus the fluid section rhythm and page gutter."
      >
        <Specimen label="Scale (Tailwind step → px)">
          <ul className="flex flex-col gap-3" role="list">
            {spacingSteps.map((step) => (
              <li key={step} className="flex items-center gap-4">
                <code className="w-10 shrink-0 font-mono text-label text-fg-muted">{step}</code>
                <span className={`h-3 bg-accent-signal ${spacingWidth[step]}`} />
                <span className="font-mono text-label text-fg-subtle">{step * 4}px</span>
              </li>
            ))}
          </ul>
        </Specimen>
        <Specimen label="Rhythm tokens">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-body-s">
            <dt>
              <code className="font-mono text-label">py-section</code>
            </dt>
            <dd className="text-fg-muted">80 → 160px · between major sections</dd>
            <dt>
              <code className="font-mono text-label">py-section-s</code>
            </dt>
            <dd className="text-fg-muted">64 → 128px · compact sections</dd>
            <dt>
              <code className="font-mono text-label">px-gutter</code>
            </dt>
            <dd className="text-fg-muted">20 → 48px · page margin</dd>
          </dl>
        </Specimen>
      </PreviewSection>

      {/* ── Borders & radius ─────────────────────────────────────── */}
      <PreviewSection
        id="shape"
        index="04"
        title="Borders & radius"
        description="Depth comes from surface tone and hairlines, never shadows. Shapes are square by default, echoing the Value Node."
      >
        <Specimen label="Borders">
          <div className="grid gap-6 sm:grid-cols-3">
            <ShapeSample className="border border-border" label="border-border · hairline" />
            <ShapeSample className="border border-border-strong" label="border-border-strong" />
            <ShapeSample
              className="border border-border-control"
              label="border-border-control · ≥3:1"
            />
          </div>
        </Specimen>
        <Specimen label="Radius">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <ShapeSample
              className="rounded-0 border border-border-strong bg-surface-1"
              label="rounded-0 · default"
            />
            <ShapeSample
              className="rounded-1 border border-border-strong bg-surface-1"
              label="rounded-1 · 2px"
            />
            <ShapeSample
              className="rounded-2 border border-border-strong bg-surface-1"
              label="rounded-2 · 4px · media"
            />
            <div className="flex flex-col gap-3">
              <div className="flex h-24 items-center">
                <Tag>rounded-pill</Tag>
              </div>
              <Label>rounded-pill · tags only</Label>
            </div>
          </div>
        </Specimen>
        <Specimen label="Surfaces">
          <div className="grid gap-6 sm:grid-cols-3">
            <ShapeSample className="border border-border bg-bg" label="bg-bg" />
            <ShapeSample className="border border-border bg-surface-1" label="bg-surface-1" />
            <ShapeSample className="border border-border bg-surface-2" label="bg-surface-2" />
          </div>
        </Specimen>
      </PreviewSection>

      {/* ── Layout ───────────────────────────────────────────────── */}
      <PreviewSection
        id="layout"
        index="05"
        title="Layout & grid"
        description="4 columns on phones, 8 on tablets, 12 on desktop. Compositions are asymmetric but always snap to the grid."
      >
        <Specimen label="Grid columns (resize to see 4 / 8 / 12)">
          <Grid className="h-24">
            {Array.from({ length: 12 }, (_, i) => (
              <div
                key={i}
                className={`flex items-end justify-center border border-accent-signal/30 bg-accent-signal/10 pb-2 font-mono text-label text-fg-subtle ${i >= 8 ? "hidden md:flex" : i >= 4 ? "hidden sm:flex" : ""}`}
              >
                {i + 1}
              </div>
            ))}
          </Grid>
        </Specimen>

        <Specimen label="rail-content · rail + content">
          <Grid className="gap-y-4">
            <Col area="rail">
              <AreaBox name="rail" />
            </Col>
            <Col area="content">
              <AreaBox name="content" />
            </Col>
          </Grid>
        </Specimen>
        <Specimen label="offset-hero · title + aside">
          <Grid className="gap-y-4">
            <Col area="title">
              <AreaBox name="title" tall />
            </Col>
            <Col area="aside">
              <AreaBox name="aside" />
            </Col>
          </Grid>
        </Specimen>
        <Specimen label="split-uneven · split-start + split-end">
          <Grid className="gap-y-4">
            <Col area="split-start">
              <AreaBox name="split-start" />
            </Col>
            <Col area="split-end">
              <AreaBox name="split-end" />
            </Col>
          </Grid>
        </Specimen>
        <Specimen label="marginalia · text + notes">
          <Grid className="gap-y-4">
            <Col area="text">
              <AreaBox name="text" tall />
            </Col>
            <Col area="notes">
              <AreaBox name="notes" />
            </Col>
          </Grid>
        </Specimen>
        <Specimen label="Containers">
          <div className="flex flex-col gap-3">
            {(["measure", "narrow", "wide", "page"] as const).map((size) => (
              <div
                key={size}
                className={`border-l-2 border-accent-signal bg-surface-1 px-4 py-2 font-mono text-label text-fg-muted ${
                  {
                    measure: "max-w-(--container-measure)",
                    narrow: "max-w-(--container-narrow)",
                    wide: "max-w-(--container-wide)",
                    page: "max-w-(--container-page)",
                  }[size]
                }`}
              >
                container-{size}
              </div>
            ))}
          </div>
        </Specimen>
      </PreviewSection>

      {/* ── Focus ────────────────────────────────────────────────── */}
      <PreviewSection
        id="focus"
        index="06"
        title="Focus"
        description="A 2px signal-blue outline with a 3px offset on every interactive element, shown for keyboard focus only. Press Tab to walk this page."
      >
        <Specimen label="Forced focus (data-force=focus)">
          <div className="flex flex-wrap items-center gap-8">
            <Button data-force="focus">Primary</Button>
            <Button variant="secondary" data-force="focus">
              Secondary
            </Button>
            <TextLink href="#focus" data-force="focus">
              Text link
            </TextLink>
          </div>
        </Specimen>
        <Specimen label="On Paper surface" surface="paper">
          <div className="flex flex-wrap items-center gap-8">
            <Button data-force="focus">Primary</Button>
            <TextLink href="#focus" data-force="focus">
              Text link
            </TextLink>
          </div>
        </Specimen>
      </PreviewSection>

      {/* ── Buttons ──────────────────────────────────────────────── */}
      <PreviewSection
        id="buttons"
        index="07"
        title="Buttons"
        description="Primary is lime with the Value Node, at most one per view. Secondary is an ivory outline that resolves to solid. Ghost is text with an arrow. Minimum target 44px."
      >
        {buttonVariants.map(({ variant, label }) => (
          <Specimen key={variant} label={`${variant} · states`}>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
              {buttonStates.map((state) => (
                <div key={state.label} className="flex flex-col items-start gap-3">
                  <Label>{state.label}</Label>
                  <Button variant={variant} data-force={state.force} disabled={state.disabled}>
                    {label}
                  </Button>
                </div>
              ))}
            </div>
          </Specimen>
        ))}
        <Specimen label="Sizes · md (44px) / lg (56px)">
          <div className="flex flex-wrap items-center gap-6">
            <Button>Medium</Button>
            <Button size="lg">Large</Button>
            <Button variant="secondary" size="lg">
              Large secondary
            </Button>
            <Button variant="ghost" size="lg">
              Large ghost
            </Button>
          </div>
        </Specimen>
        <Specimen label="ButtonLink (navigation) & plain">
          <div className="flex flex-wrap items-center gap-6">
            <ButtonLink href="/">Back to the homepage</ButtonLink>
            <ButtonLink href="/" variant="secondary" plain>
              Plain, no mark
            </ButtonLink>
            <ButtonLink href="/" variant="secondary" disabled>
              Not available yet
            </ButtonLink>
          </div>
        </Specimen>
        <Specimen label="On Paper surface (lime becomes obsidian)" surface="paper">
          <div className="flex flex-wrap items-center gap-6">
            <Button>Start a project</Button>
            <Button variant="secondary">See the work</Button>
            <Button variant="ghost">Try the Lab</Button>
          </div>
        </Specimen>
      </PreviewSection>

      {/* ── Links ────────────────────────────────────────────────── */}
      <PreviewSection
        id="links"
        index="08"
        title="Text links"
        description="Signal-blue in running text, ivory in navigation and metadata. Always underlined. External links are marked and announced, and open in the same tab."
      >
        <Specimen label="Signal · in running text">
          <Text measure>
            Every capability claim links to evidence, such as the{" "}
            <TextLink href="#links">Colophon case study</TextLink>, a{" "}
            <TextLink href="#links" data-force="hover">
              hovered link
            </TextLink>
            , or an{" "}
            <TextLink href="https://nextjs.org" external>
              external reference
            </TextLink>
            .
          </Text>
        </Specimen>
        <Specimen label="Quiet · navigation & metadata">
          <div className="flex flex-wrap gap-6">
            <TextLink href="#links" variant="quiet">
              Default
            </TextLink>
            <TextLink href="#links" variant="quiet" data-force="hover">
              Hover
            </TextLink>
            <TextLink href="#links" variant="quiet" data-force="focus">
              Focus
            </TextLink>
          </div>
        </Specimen>
        <Specimen label="On Paper surface" surface="paper">
          <Text measure>
            Long-form reading uses the <TextLink href="#links">darker signal blue</TextLink> for
            contrast on ivory.
          </Text>
        </Specimen>
      </PreviewSection>

      {/* ── Section headings ─────────────────────────────────────── */}
      <PreviewSection
        id="headings"
        index="09"
        title="Section headings"
        description="Index and eyebrow sit in the left rail, and the title starts at column four. The stack layout is for narrow contexts."
      >
        <Specimen label="layout=rail · index + eyebrow + lede">
          <SectionHeading
            index="03"
            eyebrow="Capabilities"
            title="What I build."
            lede="Three areas, one goal: products that keep working after launch."
            as="h3"
          />
        </Specimen>
        <Specimen label="layout=rail · stage eyebrow">
          <SectionHeading
            eyebrow={<StageLabel stage="F1" />}
            title="Approach"
            size="heading-l"
            as="h3"
          />
        </Specimen>
        <Specimen label="layout=stack · reveal (scroll-linked, CSS only)">
          <SectionHeading
            layout="stack"
            eyebrow="From the Lab"
            title="Working proof."
            lede="Small products built to show how I think and build."
            reveal
            as="h3"
          />
        </Specimen>
      </PreviewSection>

      {/* ── Labels & tags ────────────────────────────────────────── */}
      <PreviewSection
        id="labels"
        index="10"
        title="Labels & tags"
        description="Mono uppercase metadata. Tags are outlined and never filled."
      >
        <Specimen label="Label tones">
          <div className="flex flex-wrap gap-6">
            <Label tone="default">Default</Label>
            <Label tone="muted">Muted</Label>
            <Label>Subtle (default)</Label>
          </div>
        </Specimen>
        <Specimen label="Tag tones">
          <div className="flex flex-wrap gap-3">
            <Tag>Neutral</Tag>
            <Tag tone="signal">Signal</Tag>
            <Tag tone="value">Value</Tag>
          </div>
        </Specimen>
        <Specimen label="TagList">
          <TagList tags={["Next.js", "TypeScript", "PostgreSQL", "AI agents", "Stripe"]} />
        </Specimen>
      </PreviewSection>

      {/* ── Dividers ─────────────────────────────────────────────── */}
      <PreviewSection id="dividers" index="11" title="Dividers">
        <Specimen label="hairline · strong · label · vector">
          <div className="flex flex-col gap-10">
            <Divider />
            <Divider variant="strong" />
            <Divider variant="label" label="F2 · Build" />
            <Divider variant="vector" />
          </div>
        </Specimen>
      </PreviewSection>

      {/* ── Status ───────────────────────────────────────────────── */}
      <PreviewSection
        id="status"
        index="12"
        title="Status indicators"
        description="Square marks, never animated, and always paired with text so color is never the only signal."
      >
        <Specimen label="Inline">
          <div className="flex flex-wrap gap-6">
            {statusTones.map((tone) => (
              <StatusIndicator key={tone} tone={tone} label={tone} />
            ))}
            <StatusIndicator tone="neutral" label="planned" hollow />
          </div>
        </Specimen>
        <Specimen label="Badge">
          <div className="flex flex-wrap gap-3">
            {statusTones.map((tone) => (
              <StatusIndicator key={tone} tone={tone} label={tone} variant="badge" />
            ))}
          </div>
        </Specimen>
        <Specimen label="Lab status (honest labelling)">
          <div className="flex flex-wrap gap-3">
            {labStatuses.map((status) => (
              <LabStatus key={status} status={status} />
            ))}
          </div>
        </Specimen>
        <Specimen label="On Paper surface" surface="paper">
          <div className="flex flex-wrap gap-3">
            {statusTones.map((tone) => (
              <StatusIndicator key={tone} tone={tone} label={tone} variant="badge" />
            ))}
          </div>
        </Specimen>
      </PreviewSection>

      {/* ── Primitives ───────────────────────────────────────────── */}
      <PreviewSection
        id="primitives"
        index="13"
        title="Visual primitives"
        description="The Fidelity Scale, the Value Node and the Vector together form the brand's visual grammar."
      >
        <Specimen label="Fidelity Scale">
          <ol className="grid grid-cols-2 gap-6 sm:grid-cols-4" role="list">
            {stages.map((stage) => (
              <li key={stage} className="flex flex-col gap-4">
                <StageGlyph stage={stage} size={24} />
                <StageLabel stage={stage} />
              </li>
            ))}
          </ol>
        </Specimen>
        <Specimen label="Value Node · xs / sm / md / lg">
          <div className="flex items-end gap-6">
            <ValueNode size="xs" />
            <ValueNode size="sm" />
            <ValueNode size="md" />
            <ValueNode size="lg" />
          </div>
        </Specimen>
        <Specimen label="Vector · static">
          <div className="max-w-media">
            <Vector />
          </div>
        </Specimen>
      </PreviewSection>

      {/* ── Motion ───────────────────────────────────────────────── */}
      <PreviewSection
        id="motion"
        index="14"
        title="Motion"
        description="Motion only explains a change of state. Three signature motions, five durations and three easings. Under reduced motion everything resolves instantly to its final state."
      >
        <Specimen label="Durations, easings & the Vector">
          <MotionLab />
        </Specimen>
        <Specimen label="Fidelity Reveal · scroll-linked (Chromium / Safari 26+; static elsewhere)">
          <Reveal>
            <Heading as="p" size="display-m">
              Sharpens into place as it enters.
            </Heading>
          </Reveal>
        </Specimen>
      </PreviewSection>

      {/* ── Brand ────────────────────────────────────────────────── */}
      <PreviewSection
        id="brand"
        index="15"
        title="Brand mark"
        description="V/V. — a light outline V (the vision) merges into a solid V (the value) and ends on the Value Node like a full stop. Legible from 16px."
      >
        <Specimen label="Monogram · 16 / 20 / 24 / 32 / 48 / 96px">
          <div className="flex flex-wrap items-end gap-8 text-fg">
            {(["w-4", "w-5", "w-6", "w-8", "w-12", "w-24"] as const).map((width) => (
              <BrandMark key={width} className={width} />
            ))}
          </div>
        </Specimen>
        <Specimen label="On Paper surface · mono tone" surface="paper">
          <div className="flex flex-wrap items-end gap-8 text-fg">
            <BrandMark className="w-12" />
            <BrandMark className="w-12" tone="mono" />
          </div>
        </Specimen>
        <Specimen label="Wordmark & lockup">
          <div className="flex flex-col gap-8">
            <Wordmark className="text-display-m" />
            <BrandLockup />
          </div>
        </Specimen>
      </PreviewSection>

      {/* ── Navigation ───────────────────────────────────────────── */}
      <PreviewSection
        id="navigation"
        index="16"
        title="Navigation & profile"
        description="Indexed text navigation: the index number resolves into the Value Node on the current page, and a rule draws under the hovered item. Availability and professional links are configuration-driven and hidden when unset or invalid."
      >
        <Specimen label="Desktop navigation · current page = Work (md+)">
          <DesktopNav items={linkable(primaryNav)} pathname="/work" />
        </Specimen>
        <Specimen label="Availability states (configured in src/content/profile.ts)">
          <div className="flex flex-col gap-4">
            {(["open", "limited", "unavailable"] as const).map((status) => (
              <AvailabilityIndicator
                key={status}
                availability={resolveAvailability(verified({ status, asOf: "2026-12-01" }))}
              />
            ))}
            <Text size="body-s" tone="subtle">
              Unset → renders nothing (current configuration).
            </Text>
          </div>
        </Specimen>
        <Specimen label="Professional links · invalid destinations are filtered">
          <div className="flex flex-col gap-6">
            <ProfessionalLinks
              heading="Elsewhere (sample input below)"
              headingId="preview-links"
              links={resolveProfessionalLinks(sampleLinks)}
            />
            <ul className="flex flex-col gap-1 font-mono text-label text-fg-subtle" role="list">
              {sampleLinks.map((field) => (
                <li key={field.value.href}>
                  {isValidDestination(field.value.href) ? "shown " : "hidden"} · {field.value.href}
                </li>
              ))}
            </ul>
          </div>
        </Specimen>
      </PreviewSection>
      {/* ── Hero artwork ─────────────────────────────────────────── */}
      <PreviewSection
        id="hero-art"
        index="17"
        title="Hero artwork"
        description="The Resolution metaphor as an object. A single point opens into connections, snaps onto a grid and resolves into a cut diamond whose culet is the Value Node. Canvas on desktop with motion allowed; this static long exposure everywhere else."
      >
        <Specimen label="Static long exposure · desktop layout (fallback for reduced motion / no canvas)">
          <HeroArtStatic width={560} height={420} layout={DESKTOP_LAYOUT} className="max-w-media" />
        </Specimen>
        <Specimen label="Static long exposure · compact layout (phones & tablets)">
          <HeroArtStatic width={360} height={220} layout={COMPACT_LAYOUT} className="max-w-media" />
        </Specimen>
        <Specimen label="Stage caption · Fidelity Scale readout (static = F3 reached)">
          <HeroProvider>
            <HeroStageCaption className="max-w-media" />
          </HeroProvider>
        </Specimen>
      </PreviewSection>
      {/* ── Expertise ────────────────────────────────────────────── */}
      <PreviewSection
        id="expertise"
        index="18"
        title="Expertise components"
        description="Business objectives as an editorial index (never card grids) and technical disciplines as ledger rows. All content comes from src/content/expertise.ts. Objective sections rotate through three layouts on /expertise: statement, split and ledger."
      >
        <Specimen label="ObjectiveIndex · feature (homepage)">
          <ObjectiveIndex objectives={objectives.slice(0, 3)} />
        </Specimen>
        <Specimen label="ObjectiveIndex · contents (/expertise)">
          <ObjectiveIndex objectives={objectives} variant="contents" />
        </Specimen>
        <Specimen label="TechGroupRow · draft technologies show only in development">
          <ol role="list">
            <TechGroupRow group={techGroups[0]!} index={0} />
          </ol>
        </Specimen>
      </PreviewSection>
      {/* ── Work ─────────────────────────────────────────────────── */}
      <PreviewSection
        id="work"
        index="19"
        title="Work components"
        description="Design plates stand in for screenshots until real ones exist, and are labelled as such. Kind and status badges always appear together, so a demonstration never reads as client work and unfinished work never reads as complete."
      >
        <Specimen label="ProjectBadges · every kind × status">
          <div className="flex flex-col gap-3">
            {previewProjects.map((project) => (
              <ProjectBadges key={project.slug + project.kind + project.status} project={project} />
            ))}
          </div>
        </Specimen>
        <Specimen label="ProjectPreview · design plates (panorama / wide / standard / tall)">
          <div className="grid gap-6 md:grid-cols-2">
            <ProjectPreview project={previewProjects[2]!} aspect="wide" />
            <ProjectPreview project={previewProjects[0]!} aspect="standard" />
            <ProjectPreview project={previewProjects[1]!} aspect="tall" className="max-w-figure" />
          </div>
        </Specimen>
        <Specimen label="CategoryFilter · static links, aria-current on the active filter">
          <CategoryFilter active="ai" />
        </Specimen>
      </PreviewSection>
      {/* ── About (Phase 14) ─────────────────────────────────────── */}
      <PreviewSection
        id="about"
        index="21"
        title="Career timeline"
        description="Layout specimen with placeholder text only. Real entries come exclusively from verified fields in src/content/profile.ts; the public section stays hidden until one exists."
      >
        <Specimen label="CareerTimeline · current role (solid marker), past role, draft entry (development only)">
          <CareerTimeline
            entries={[
              {
                organization: "Organisation",
                role: "Role title",
                start: "2023-01",
                kind: "employment",
                location: "City",
                summary:
                  "Specimen summary: one or two sentences about the work, in the owner's words.",
                highlights: ["Specimen highlight one", "Specimen highlight two"],
                isDraft: false,
                period: "Jan 2023 – Present",
              },
              {
                organization: "Organisation",
                role: "Role title",
                start: "2020-05",
                end: "2022-12",
                kind: "freelance",
                summary: "Specimen summary for a past role.",
                isDraft: false,
                period: "May 2020 – Dec 2022",
              },
              {
                organization: "Organisation",
                role: "Role title",
                start: "2018-09",
                end: "2020-04",
                isDraft: true,
                period: "Sep 2018 – Apr 2020",
              },
            ]}
          />
        </Specimen>
      </PreviewSection>
      {/* ── Contact (Phase 15, ADR 0014) ─────────────────────────── */}
      <PreviewSection
        id="contact"
        index="22"
        title="Contact"
        description="ContactForm in each mode and result state, and the homepage closing section. The address shown is a specimen (portfolio.test); the real one comes only from CONTACT_EMAIL."
      >
        <Specimen label="ContactForm · deliver mode, idle (submit to see validation errors)">
          <Suspense fallback={null}>
            <ContactForm mode="deliver" email="hello@portfolio.test" />
          </Suspense>
        </Specimen>
        <Specimen label="ContactForm · sent (only after the provider accepted the message)">
          <Suspense fallback={null}>
            <ContactForm
              mode="deliver"
              email={null}
              initialStatus={{ kind: "sent", email: "alex@company.io" }}
            />
          </Suspense>
        </Specimen>
        <Specimen label="ContactForm · delivery failed (form kept, email fallback offered)">
          <Suspense fallback={null}>
            <ContactForm
              mode="deliver"
              email="hello@portfolio.test"
              initialStatus={{ kind: "failed", message: "The email service didn't accept it." }}
            />
          </Suspense>
        </Specimen>
        <Specimen label="ContactForm · mailto mode, message prepared (nothing sent)">
          <Suspense fallback={null}>
            <ContactForm
              mode="mailto"
              email="hello@portfolio.test"
              initialStatus={{
                kind: "mailto",
                href: "mailto:hello@portfolio.test?subject=Portfolio%20enquiry",
                text: "Specimen message",
                truncated: true,
              }}
            />
          </Suspense>
        </Specimen>
        <Specimen label="ContactSection · homepage closing section">
          <ContactSection index="05" />
        </Specimen>
      </PreviewSection>
      {/* ── Charts & product frames (ADR 0009) ───────────────────── */}
      <PreviewSection
        id="charts"
        index="20"
        title="Charts and product frames"
        description="Single-hue charts with tooltips and a table view. Inside a data-product frame they take that product's palette; outside, the brand default."
      >
        <Specimen label="Default (portfolio) theme">
          <ChartSpecimens />
        </Specimen>
        <Specimen label='data-product="maison"'>
          <ChartSpecimens product="maison" />
        </Specimen>
        <Specimen label='data-product="orbit"'>
          <ChartSpecimens product="orbit" />
        </Specimen>
        <Specimen label='data-product="finora"'>
          <ChartSpecimens product="finora" />
        </Specimen>
      </PreviewSection>
    </Container>
  );
}

/* ── Local helpers ───────────────────────────────────────────────────── */

function TypeSample({
  size,
  children,
}: {
  size: (typeof typeScale)[number]["size"];
  children: string;
}) {
  if (size === "label") return <Label tone="default">{children}</Label>;
  if (size === "code") return <code className="font-mono text-code text-fg">{children}</code>;
  if (size === "body-l" || size === "body" || size === "body-s") {
    return (
      <Text size={size} measure>
        {children}
      </Text>
    );
  }
  return (
    <Heading as="p" size={size}>
      {children}
    </Heading>
  );
}

function ShapeSample({ className, label }: { className: string; label: string }) {
  return (
    <div className="flex flex-col gap-3">
      <div className={`h-24 ${className}`} />
      <Label>{label}</Label>
    </div>
  );
}

function AreaBox({ name, tall = false }: { name: string; tall?: boolean }) {
  return (
    <div
      className={`flex items-start border border-dashed border-accent-signal/50 bg-accent-signal/10 p-3 font-mono text-label text-fg-muted ${tall ? "h-28" : "h-16"}`}
    >
      {name}
    </div>
  );
}

function BreakpointIndicator() {
  return (
    <span className="font-mono text-label text-fg uppercase">
      <span className="sm:hidden">Viewport: base · &lt; 640 · 4 cols</span>
      <span className="hidden sm:inline md:hidden">Viewport: sm · 640+ · 8 cols</span>
      <span className="hidden md:inline lg:hidden">Viewport: md · 1024+ · 12 cols</span>
      <span className="hidden lg:inline">Viewport: lg · 1440+ · 12 cols</span>
    </span>
  );
}
