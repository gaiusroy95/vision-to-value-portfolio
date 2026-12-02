/**
 * Cortex sample library — SYNTHETIC documents for a FICTIONAL company,
 * "Lumen Freight Co.". Written for this demonstration; any resemblance to a
 * real organisation's policies is coincidental. Safe to ship publicly.
 *
 * Each section becomes one retrievable passage, so citations always point at
 * a real, quotable block of text.
 */

export type DocumentId = "handbook" | "security" | "support" | "incidents" | "product";

export interface CortexSection {
  heading: string;
  body: string;
}

export interface CortexDocument {
  id: DocumentId;
  title: string;
  kind: "Policy" | "Handbook" | "Playbook" | "Runbook" | "FAQ";
  /** ISO date the (fictional) document was last revised. */
  updated: string;
  summary: string;
  sections: CortexSection[];
}

export const COMPANY = "Lumen Freight Co. (fictional)";

export const documents: readonly CortexDocument[] = [
  {
    id: "handbook",
    title: "Employee Handbook: Work & Leave",
    kind: "Handbook",
    updated: "2026-09-01",
    summary: "Working hours, remote work, equipment and leave.",
    sections: [
      {
        heading: "Working hours",
        body: "Core collaboration hours are 10:00 to 15:00 in each team's home time zone. Outside core hours, employees plan their own schedule. Meetings should not be booked outside core hours without the attendee's agreement.",
      },
      {
        heading: "Remote work",
        body: "Employees may work remotely up to three days per week. Fully remote arrangements require written approval from a department head. When working remotely, employees must use the company VPN for any access to internal systems.",
      },
      {
        heading: "Equipment",
        body: "Every new employee receives a laptop and a one-time home office allowance of 400 euros. Equipment remains company property and must be returned within ten working days of leaving the company.",
      },
      {
        heading: "Annual leave",
        body: "Full-time employees receive 26 days of paid annual leave per calendar year. Up to five unused days may be carried over and must be taken before the end of March. Leave requests should be submitted at least two weeks in advance.",
      },
      {
        heading: "Sick leave",
        body: "Employees who are unwell should notify their manager before 10:00 on the first day of absence. A medical certificate is required from the fourth consecutive day of sick leave.",
      },
    ],
  },
  {
    id: "security",
    title: "Information Security Policy",
    kind: "Policy",
    updated: "2026-07-15",
    summary: "Passwords, devices, data classification and reporting.",
    sections: [
      {
        heading: "Passwords and multi-factor authentication",
        body: "Passwords must be at least 14 characters long and stored only in the company password manager. Multi-factor authentication is mandatory for email, the VPN and every system that holds customer data. Hardware security keys are preferred over SMS codes.",
      },
      {
        heading: "Device security",
        body: "Company laptops must use full-disk encryption and lock automatically after five minutes of inactivity. Operating system security updates must be installed within seven days of release.",
      },
      {
        heading: "Data classification",
        body: "Information is classified as Public, Internal, Confidential or Restricted. Customer shipment data is Confidential. Restricted data, such as payment details, may only be stored in systems approved by the security team.",
      },
      {
        heading: "Reporting a security incident",
        body: "Suspected security incidents, including lost devices and phishing emails, must be reported to the security team within one hour of discovery through the #security-alerts channel. Do not attempt to investigate a suspected breach on your own.",
      },
    ],
  },
  {
    id: "support",
    title: "Customer Support Playbook",
    kind: "Playbook",
    updated: "2026-10-02",
    summary: "Response targets, escalation, refunds and tone of voice.",
    sections: [
      {
        heading: "Response targets",
        body: "Every customer message receives a first response within four business hours. Messages from customers on the Enterprise plan receive a first response within one business hour. Response targets apply to working days only.",
      },
      {
        heading: "Escalation",
        body: "Tickets that cannot be resolved within two business days are escalated to a support lead. Any issue affecting more than ten customers at once is treated as a possible incident and reported to the on-call engineer.",
      },
      {
        heading: "Refunds",
        body: "Support agents may approve refunds up to 250 euros without further sign-off. Larger refunds require approval from the support lead. Every refund must be recorded in the billing system with the reason for the refund.",
      },
      {
        heading: "Tone of voice",
        body: "Replies use plain language, avoid internal jargon and state the next step clearly. Agents sign replies with their first name and never promise delivery dates that the operations team has not confirmed.",
      },
    ],
  },
  {
    id: "incidents",
    title: "Incident Response Runbook",
    kind: "Runbook",
    updated: "2026-08-20",
    summary: "Severity levels, on-call duties, communication and reviews.",
    sections: [
      {
        heading: "Severity levels",
        body: "SEV1 means the tracking platform is unavailable for all customers. SEV2 means a major feature is degraded or a subset of customers is affected. SEV3 covers minor issues with a workaround. SEV1 and SEV2 incidents require an incident commander.",
      },
      {
        heading: "On-call",
        body: "Engineers rotate on-call duty weekly, starting every Monday at 09:00. The on-call engineer must acknowledge a page within fifteen minutes. If a page is not acknowledged, it escalates automatically to the secondary on-call engineer.",
      },
      {
        heading: "Communication",
        body: "During a SEV1 incident, the incident commander posts a status update every thirty minutes. Customer-facing updates are published on the status page by the support lead, not by engineers.",
      },
      {
        heading: "Post-incident review",
        body: "Every SEV1 and SEV2 incident receives a blameless written review within five working days. The review lists the timeline, the root cause and follow-up actions, each with an owner and a due date.",
      },
    ],
  },
  {
    id: "product",
    title: "Lumen Track: Product FAQ",
    kind: "FAQ",
    updated: "2026-10-28",
    summary: "Integrations, data retention, API limits and exports.",
    sections: [
      {
        heading: "Integrations",
        body: "Lumen Track connects to carriers through a standard webhook integration. Shopify and WooCommerce stores can be connected from the settings page without writing code.",
      },
      {
        heading: "Data retention",
        body: "Shipment tracking events are retained for 24 months. Customers on the Enterprise plan can request a retention period of up to seven years. Deleted accounts are permanently erased after 30 days.",
      },
      {
        heading: "API limits",
        body: "The public API allows 600 requests per minute per account. Requests above the limit receive an HTTP 429 response with a Retry-After header. Enterprise customers can request a higher limit.",
      },
      {
        heading: "Exports",
        body: "Shipment history can be exported as CSV from the reports page. Exports include up to 100,000 rows; larger exports are delivered by email as a download link that expires after seven days.",
      },
    ],
  },
];

export const documentIds = documents.map((document) => document.id) as DocumentId[];

export const isDocumentId = (value: string): value is DocumentId =>
  (documentIds as string[]).includes(value);

/** Example questions shown in the empty state; each is answerable from the library. */
export const suggestedQuestions = [
  "How many days a week can I work remotely?",
  "How quickly must a security incident be reported?",
  "Who can approve a refund of 400 euros?",
  "What is the difference between SEV1 and SEV2?",
  "How long are shipment tracking events retained?",
] as const;
