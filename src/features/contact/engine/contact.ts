/**
 * Contact form rules (ADR 0014): one pure validator shared by the browser
 * (instant feedback, mailto fallback) and the server (the check that counts).
 * No dependencies, so it adds almost nothing to the page.
 */

export const OPPORTUNITIES = [
  {
    id: "full-time",
    label: "Full-time remote opportunities",
    description: "A permanent position on a product or engineering team, working remotely.",
  },
  {
    id: "collaboration",
    label: "Long-term technical collaboration",
    description: "An ongoing partnership: an engineer your team can rely on over time.",
  },
  {
    id: "freelance",
    label: "Freelance projects",
    description: "A defined piece of work with a clear outcome: a feature, an integration, a fix.",
  },
  {
    id: "startup",
    label: "Startup product development",
    description: "Taking a product from idea to first release: an MVP, a prototype or a rebuild.",
  },
  {
    id: "ai-automation",
    label: "AI and business automation",
    description:
      "Assistants grounded in your data, workflow automation and integrations between tools.",
  },
] as const;

export type OpportunityId = (typeof OPPORTUNITIES)[number]["id"];

export const TIMELINES = [
  { id: "asap", label: "As soon as possible" },
  { id: "month", label: "Within a month" },
  { id: "quarter", label: "In 1–3 months" },
  { id: "later", label: "In 3–6 months" },
  { id: "unsure", label: "Not sure yet" },
] as const;

export type TimelineId = (typeof TIMELINES)[number]["id"];

export const LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  company: { max: 120 },
  message: { min: 20, max: 4000 },
  maxLinks: 3,
  maxBodyBytes: 16 * 1024,
  /** Faster than this looks like a script, not a person. */
  minFillMs: 3000,
  /** Older than this: the page was left open too long; reload. */
  maxFillMs: 24 * 60 * 60 * 1000,
} as const;

export interface ContactInput {
  name: string;
  email: string;
  company?: string;
  type: string;
  message: string;
  timeline?: string;
}

export interface ContactData {
  name: string;
  email: string;
  company: string | null;
  type: OpportunityId;
  message: string;
  timeline: TimelineId | null;
}

export type ContactErrors = Partial<Record<keyof ContactInput, string>>;

export type Validation = { ok: true; data: ContactData } | { ok: false; errors: ContactErrors };

/** NFKC; remove control and zero-width characters; keep newlines only where allowed. */
export function clean(text: unknown, multiline = false): string {
  if (typeof text !== "string") return "";
  let value = text
    .normalize("NFKC")
    .replace(/[\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFEFF]/g, "");
  value = multiline
    ? value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
    : value.replace(/[\u0000-\u001F\u007F]/g, " ");
  return multiline ? value.replace(/\n{3,}/g, "\n\n").trim() : value.replace(/\s+/g, " ").trim();
}

const EMAIL = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[A-Za-z]{2,}$/;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)\S+/gi;

export const isOpportunity = (value: string): value is OpportunityId =>
  OPPORTUNITIES.some((o) => o.id === value);
const isTimeline = (value: string): value is TimelineId => TIMELINES.some((t) => t.id === value);

export function validateContact(input: Partial<ContactInput>): Validation {
  const name = clean(input.name);
  const email = clean(input.email).toLowerCase();
  const company = clean(input.company);
  const type = clean(input.type);
  const message = clean(input.message, true);
  const timeline = clean(input.timeline);
  const errors: ContactErrors = {};

  if (name.length < LIMITS.name.min) errors.name = "Please enter your name.";
  else if (name.length > LIMITS.name.max)
    errors.name = `Please keep your name under ${LIMITS.name.max} characters.`;
  else if (URL_PATTERN.test(name)) errors.name = "Please enter a name, not a link.";
  URL_PATTERN.lastIndex = 0;

  if (!email) errors.email = "Please enter your email address so I can reply.";
  else if (email.length > LIMITS.email.max || !EMAIL.test(email)) {
    errors.email = "Please enter an email address like name@company.com.";
  }

  if (company.length > LIMITS.company.max) {
    errors.company = `Please keep the company name under ${LIMITS.company.max} characters.`;
  }

  if (!isOpportunity(type)) errors.type = "Please choose what you'd like to talk about.";

  if (message.length < LIMITS.message.min) {
    errors.message = `Please describe the project or role in at least ${LIMITS.message.min} characters.`;
  } else if (message.length > LIMITS.message.max) {
    errors.message = `Please keep the description under ${LIMITS.message.max.toLocaleString("en-GB")} characters.`;
  } else if ((message.match(URL_PATTERN) ?? []).length > LIMITS.maxLinks) {
    errors.message = `Please include at most ${LIMITS.maxLinks} links.`;
  }

  if (timeline && !isTimeline(timeline))
    errors.timeline = "Please choose a timeline from the list.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      name,
      email,
      company: company || null,
      type: type as OpportunityId,
      message,
      timeline: (timeline || null) as TimelineId | null,
    },
  };
}

export const opportunityLabel = (id: OpportunityId) =>
  OPPORTUNITIES.find((o) => o.id === id)!.label;
export const timelineLabel = (id: TimelineId) => TIMELINES.find((t) => t.id === id)!.label;

/** Subject line: no line breaks (header injection), bounded length. */
export function subjectFor(data: ContactData): string {
  return `Portfolio enquiry: ${opportunityLabel(data.type)} from ${data.name}`
    .replace(/[\r\n]+/g, " ")
    .slice(0, 150);
}

export function plainTextFor(data: ContactData): string {
  return [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    data.company ? `Company: ${data.company}` : null,
    `Opportunity: ${opportunityLabel(data.type)}`,
    data.timeline ? `Timeline: ${timelineLabel(data.timeline)}` : null,
    "",
    data.message,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** HTML version of the email: every value escaped, nothing linkified. */
export function htmlFor(data: ContactData): string {
  const row = (label: string, value: string) =>
    `<tr><td style="padding:4px 12px 4px 0;color:#555">${label}</td><td style="padding:4px 0">${escapeHtml(value)}</td></tr>`;
  return [
    "<table>",
    row("Name", data.name),
    row("Email", data.email),
    data.company ? row("Company", data.company) : "",
    row("Opportunity", opportunityLabel(data.type)),
    data.timeline ? row("Timeline", timelineLabel(data.timeline)) : "",
    "</table>",
    `<p style="white-space:pre-wrap">${escapeHtml(data.message)}</p>`,
  ].join("");
}

export const MAILTO_MAX = 1800;

/**
 * mailto: link with the message prefilled, for sites without a delivery
 * provider. Long messages are shortened (mail apps cap URL length) with a
 * note; the page also offers a copy button for the full text.
 */
export function buildMailto(to: string, data: ContactData): { href: string; truncated: boolean } {
  const subject = encodeURIComponent(subjectFor(data));
  let body = plainTextFor(data);
  let truncated = false;
  const make = (text: string) => `mailto:${to}?subject=${subject}&body=${encodeURIComponent(text)}`;
  while (make(body).length > MAILTO_MAX && body.length > 0) {
    truncated = true;
    body = body.slice(0, Math.floor(body.length * 0.9));
  }
  if (truncated) body = `${body.trimEnd()}\n\n[Shortened: please paste the full message here.]`;
  return { href: make(body), truncated };
}
