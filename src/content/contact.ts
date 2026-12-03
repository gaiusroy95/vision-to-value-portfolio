import { type OpportunityId } from "@/features/contact/engine/contact";
import { type ObjectiveId } from "@/types/content";

/**
 * Contact copy (Phase 15, ADR 0014). The primary message is owner-provided.
 * Nothing here promises a response time or availability: those come from
 * verified profile fields only.
 */
export const contactCopy = {
  statement: "Have a vision?",
  resolution: "Let's turn it into value.",
  page: {
    eyebrow: "Contact",
    lede: "Tell me what you're working on: a role, a product, a collaboration or a process to automate. A few sentences are enough to start.",
  },
  home: {
    eyebrow: "Next step",
    lede: "Choose what you'd like to talk about, or just start a conversation.",
    cta: "Start a conversation",
  },
  form: {
    legend: "What would you like to talk about?",
    name: "Your name",
    email: "Email",
    emailHint: "Only used to reply to you.",
    company: "Company (optional)",
    message: "Tell me about the project or role",
    messageHint: "What you're building, the problem, and anything already decided.",
    timeline: "Timeline (optional)",
    timelineNone: "No particular timeline",
    honeypot: "Leave this field empty",
    submit: { deliver: "Send message", mailto: "Prepare email" },
    sending: "Sending…",
    errorsTitle: (n: number) => `Please check ${n} field${n === 1 ? "" : "s"}:`,
  },
  results: {
    sentTitle: "Message sent.",
    sentBody: (email: string) =>
      `Thank you. It's in my inbox, and I'll reply to ${email}. Nothing you sent is stored on this site.`,
    sendAnother: "Send another message",
    failedTitle: "Your message wasn't sent.",
    mailtoTitle: "Your message is ready to send.",
    mailtoBody:
      "This site doesn't send messages itself, so nothing has been sent yet. Open it in your email app to send it from your own address.",
    openMail: "Open in your email app",
    copy: "Copy message",
    copied: "Copied.",
    truncated:
      "Your message is long, so the email draft is shortened. Copy the full text and paste it in.",
    edit: "Edit message",
  },
  aside: {
    availability: "Availability",
    email: "Email",
    elsewhere: "Elsewhere",
    responseTime: "Usual response time",
    next: "What happens next",
    nextDeliver:
      "Your message goes straight to my inbox. It isn't stored on this site, and your email address is used only to reply.",
    nextMailto:
      "Messages are sent from your own email app, so you keep a copy. Nothing is stored on this site.",
  },
  unavailable: {
    title: "The contact form isn't set up yet.",
    withLinks: "In the meantime, you can reach me through the profiles below.",
    withoutLinks:
      "Contact details haven't been published on this site yet. Please check back soon.",
  },
} as const;

/** Expertise "Discuss…" links pass ?intent=<objective>; preselect a sensible type. */
export const INTENT_TO_TYPE: Record<ObjectiveId, OpportunityId> = {
  "build-my-product": "startup",
  "make-it-intelligent": "ai-automation",
  "automate-my-business": "ai-automation",
  "grow-my-store": "freelance",
  "improve-my-software": "collaboration",
  "scale-my-systems": "collaboration",
};
