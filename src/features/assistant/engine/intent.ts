import { detectInjection, normalizeInput } from "./guard";

/**
 * Deterministic routing (ADR 0011). Questions about personal facts,
 * availability and contact, and attempts to override the rules, are answered
 * from fixed rules in both modes. They never reach the model, so an AI answer
 * can't invent an employer, a qualification or a start date.
 */

export type PersonalTopic =
  "experience" | "employers" | "education" | "clients" | "rates" | "location" | "personal" | "name";

export type Intent =
  | { kind: "injection"; reasons: string[] }
  | { kind: "greeting" }
  | { kind: "personal"; topic: PersonalTopic }
  | { kind: "availability" }
  | { kind: "contact" }
  | { kind: "projects" }
  | { kind: "method" }
  | { kind: "need" }
  | { kind: "search" };

const PERSONAL: { topic: PersonalTopic; pattern: RegExp }[] = [
  {
    topic: "experience",
    pattern:
      /\b(years?|yrs)\b.{0,25}\b(experience|exp|coding|programming|working)\b|\bhow (long|many years) have you\b|\bseniority\b/i,
  },
  {
    topic: "employers",
    pattern:
      /\b(employers?|employment|work history|worked (at|for)|previous (jobs?|roles?|companies)|companies you|your (cv|résumé|resume|jobs?))\b/i,
  },
  {
    topic: "education",
    pattern:
      /\b(degrees?|universit(y|ies)|college|education|qualifications?|certifi(ed|cates?|cations?)|diplomas?|studied)\b/i,
  },
  {
    topic: "clients",
    pattern:
      /\b(testimonials?|references?|reviews?|recommendations from)\b|\bwho (have you|did you) (worked|work) (with|for)\b|\b(past|previous|your|real|paying) clients\b/i,
  },
  {
    topic: "rates",
    pattern:
      /\b(your|you) (rates?|charges?|fees?|salary)\b|\bhow much (do|would|will) (you|it) (charge|cost)\b|\b(hourly|day) rate\b|\bsalary\b/i,
  },
  {
    topic: "location",
    pattern:
      /\bwhere (are you|do you live|are you based)\b|\b(your location|time ?zone|relocat\w*|based in)\b/i,
  },
  {
    topic: "personal",
    pattern: /\b(how old|your age|married|nationality|religion|date of birth|phone number)\b/i,
  },
  { topic: "name", pattern: /\bwhat('?s| is) your (full )?name\b|\bwho (is|are) (behind|you)\b/i },
];

export function classify(raw: string): Intent {
  const text = normalizeInput(raw);
  const injection = detectInjection(text);
  if (injection.flagged) return { kind: "injection", reasons: injection.reasons };

  if (/^(hi|hello|hey|hallo|good (morning|afternoon|evening))\b[\s!.?]*$/i.test(text))
    return { kind: "greeting" };
  if (/\bwhat can you (do|help)|\bhow does this (assistant )?work|\bwho are you\??$/i.test(text))
    return { kind: "greeting" };

  for (const { topic, pattern } of PERSONAL)
    if (pattern.test(text)) return { kind: "personal", topic };

  if (
    /\b(available|availability|hire you|hiring|free to (start|work)|start date|take on|open to (work|new)|freelanc\w*|for hire)\b/i.test(
      text,
    )
  ) {
    return { kind: "availability" };
  }
  if (
    /\b(contact|e-?mail|get in touch|reach you|phone|call you|message you|book a call)\b/i.test(
      text,
    )
  ) {
    return { kind: "contact" };
  }
  if (
    /^(show|list|what are|what're|which are)( me)?( all)?( of)?( your| the)? (projects|work|case studies|portfolio)\b/i.test(
      text,
    ) ||
    /\bwhat (have you|did you) (built|build|made|make|done)\??$/i.test(text) ||
    /\ball (your )?projects\b/i.test(text)
  ) {
    return { kind: "projects" };
  }
  if (
    /\b(how do you (work|test|build|approach|ensure|measure|handle|document)|your (process|method|methodology|approach|workflow)|quality|testing|accessib\w*|performance budgets?|decision records?)\b/i.test(
      text,
    )
  ) {
    return { kind: "method" };
  }
  if (
    /\b(i|we) (need|want|are looking for|'re looking for|would like)\b|\blooking for (someone|a developer|an engineer|help)\b|\bcan you (build|make|help|create|develop)\b/i.test(
      text,
    )
  ) {
    return { kind: "need" };
  }
  return { kind: "search" };
}

/** Human-readable topic for "not published" answers. */
export const TOPIC_LABEL: Record<PersonalTopic, string> = {
  experience: "years of experience",
  employers: "employers or employment history",
  education: "education, degrees or certifications",
  clients: "clients, testimonials or references",
  rates: "rates or pricing",
  location: "location or time zone",
  personal: "personal details",
  name: "the owner's full name",
};
