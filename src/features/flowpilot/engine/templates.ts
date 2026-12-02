import { type Scenario } from "./execute";
import { type Workflow } from "./model";

/**
 * Demonstration workflows and their sample inputs (synthetic data only).
 * Canvas columns sit 232 px apart; nodes are 192 × 88 (see editor/geometry.ts).
 */

const col = (i: number) => 24 + i * 232;

export interface WorkflowTemplate {
  id: "onboarding" | "invoices" | "tickets";
  name: string;
  summary: string;
  workflow: Workflow;
  scenarios: Scenario[];
}

/* ── 1. Customer onboarding ──────────────────────────────────────────── */

const onboarding: WorkflowTemplate = {
  id: "onboarding",
  name: "Customer onboarding",
  summary:
    "Validates a signup, records it in the CRM, then routes enterprise customers to an account manager and everyone else to a welcome email.",
  workflow: {
    id: "onboarding",
    name: "Customer onboarding",
    description: "New signups become CRM contacts with the right follow-up.",
    nodes: [
      {
        id: "signup",
        type: "trigger.form",
        label: "Signup form submitted",
        position: { x: col(0), y: 200 },
        config: { form: "Website signup" },
      },
      {
        id: "check",
        type: "data.require",
        label: "Check signup details",
        position: { x: col(1), y: 200 },
        config: { fields: "trigger.email, trigger.name, trigger.company, trigger.plan" },
      },
      {
        id: "crm",
        type: "crm.upsert",
        label: "Create CRM contact",
        position: { x: col(2), y: 200 },
        config: {
          email: "{{trigger.email}}",
          name: "{{trigger.name}}",
          company: "{{trigger.company}}",
        },
        errorPolicy: { retries: 2, onError: "stop" },
      },
      {
        id: "is-enterprise",
        type: "condition.if",
        label: "Enterprise plan?",
        position: { x: col(3), y: 200 },
        config: { field: "trigger.plan", operator: "equals", value: "enterprise" },
      },
      {
        id: "assign",
        type: "team.assign",
        label: "Assign account manager",
        position: { x: col(4), y: 80 },
        config: { team: "account-management", key: "{{trigger.company}}" },
      },
      {
        id: "notify-sales",
        type: "chat.notify",
        label: "Notify sales",
        position: { x: col(5), y: 80 },
        config: {
          channel: "#sales",
          message: "New enterprise customer {{trigger.company}}, owner {{assignment.owner}}.",
        },
      },
      {
        id: "welcome",
        type: "email.send",
        label: "Send welcome email",
        position: { x: col(4), y: 330 },
        config: {
          to: "{{trigger.email}}",
          subject: "Welcome aboard, {{trigger.name}}",
          body: "Your workspace for {{trigger.company}} is ready.",
        },
      },
      {
        id: "check-in",
        type: "task.create",
        label: "Schedule check-in",
        position: { x: col(5), y: 330 },
        config: { title: "Check in with {{trigger.company}}", dueInDays: 7, assignee: "" },
      },
    ],
    edges: [
      { id: "e-signup-check", source: "signup", sourcePort: "out", target: "check" },
      { id: "e-check-crm", source: "check", sourcePort: "out", target: "crm" },
      { id: "e-crm-plan", source: "crm", sourcePort: "out", target: "is-enterprise" },
      { id: "e-plan-assign", source: "is-enterprise", sourcePort: "true", target: "assign" },
      { id: "e-assign-notify", source: "assign", sourcePort: "out", target: "notify-sales" },
      { id: "e-plan-welcome", source: "is-enterprise", sourcePort: "false", target: "welcome" },
      { id: "e-welcome-checkin", source: "welcome", sourcePort: "out", target: "check-in" },
    ],
  },
  scenarios: [
    {
      id: "self-serve",
      label: "Starter plan signup",
      description: "A small studio signs up for the starter plan.",
      input: {
        name: "Elif Arslan",
        email: "elif.arslan@example.com",
        company: "Halden Studio",
        plan: "starter",
        receivedAt: "2026-12-02T09:14:00Z",
      },
      expected: "succeeded",
    },
    {
      id: "enterprise",
      label: "Enterprise signup",
      description: "A logistics company signs up for the enterprise plan.",
      input: {
        name: "Marcus Weber",
        email: "m.weber@example.org",
        company: "Brightmoor Logistics",
        plan: "enterprise",
        receivedAt: "2026-12-02T10:02:00Z",
      },
      expected: "succeeded",
    },
    {
      id: "crm-outage",
      label: "CRM briefly unavailable",
      description: "The CRM fails twice with a 503, then recovers. The step retries.",
      input: {
        name: "Noor Haddad",
        email: "noor@example.com",
        company: "Kestrel Analytics",
        plan: "starter",
        receivedAt: "2026-12-02T11:40:00Z",
      },
      faults: { "crm.upsert": 2 },
      expected: "succeeded",
    },
    {
      id: "invalid-email",
      label: "Invalid email address",
      description: "The signup has a malformed email address, so the run stops before the CRM.",
      input: {
        name: "Sam Ortiz",
        email: "sam.ortiz.example.com",
        company: "Ortiz & Daughters",
        plan: "starter",
        receivedAt: "2026-12-02T12:05:00Z",
      },
      expected: "failed",
    },
  ],
};

/* ── 2. Invoice processing ───────────────────────────────────────────── */

const invoiceText = (lines: string[]) => lines.join("\n");

const invoices: WorkflowTemplate = {
  id: "invoices",
  name: "Invoice processing",
  summary:
    "Extracts invoice fields, checks the vendor, requires a matching purchase order above 5,000, and schedules payment. No money moves.",
  workflow: {
    id: "invoices",
    name: "Invoice processing",
    description: "Incoming invoices are checked and scheduled for payment.",
    nodes: [
      {
        id: "inbox",
        type: "trigger.inbox",
        label: "Invoice received",
        position: { x: col(0), y: 200 },
        config: { mailbox: "invoices@example.com" },
      },
      {
        id: "extract",
        type: "invoice.extract",
        label: "Extract invoice fields",
        position: { x: col(1), y: 200 },
        config: { source: "trigger.text", currency: "EUR" },
      },
      {
        id: "vendor",
        type: "vendor.verify",
        label: "Verify vendor",
        position: { x: col(2), y: 200 },
        config: { vendor: "{{trigger.vendor}}" },
        errorPolicy: { retries: 1, onError: "stop" },
      },
      {
        id: "is-large",
        type: "condition.if",
        label: "Over 5,000?",
        position: { x: col(3), y: 200 },
        config: { field: "invoice.amount", operator: "greater_than", value: "5000" },
      },
      {
        id: "approval",
        type: "approval.request",
        label: "Match purchase order",
        position: { x: col(4), y: 80 },
        config: { approver: "Finance manager" },
      },
      {
        id: "payment",
        type: "payment.schedule",
        label: "Schedule payment",
        position: { x: col(5), y: 200 },
        config: {
          amount: "invoice.amount",
          currency: "invoice.currency",
          payOn: "invoice.dueDate",
          limit: 20000,
        },
        errorPolicy: { retries: 2, onError: "stop" },
      },
      {
        id: "notify-finance",
        type: "chat.notify",
        label: "Notify finance",
        position: { x: col(5), y: 360 },
        config: {
          channel: "#finance",
          message:
            "{{invoice.number}} from {{vendor.name}} scheduled for {{payment.scheduledFor}}.",
        },
      },
    ],
    edges: [
      { id: "e-inbox-extract", source: "inbox", sourcePort: "out", target: "extract" },
      { id: "e-extract-vendor", source: "extract", sourcePort: "out", target: "vendor" },
      { id: "e-vendor-large", source: "vendor", sourcePort: "out", target: "is-large" },
      { id: "e-large-approval", source: "is-large", sourcePort: "true", target: "approval" },
      { id: "e-approval-payment", source: "approval", sourcePort: "out", target: "payment" },
      { id: "e-large-payment", source: "is-large", sourcePort: "false", target: "payment" },
      { id: "e-payment-notify", source: "payment", sourcePort: "out", target: "notify-finance" },
    ],
  },
  scenarios: [
    {
      id: "small",
      label: "Office supplies, 1,240 EUR",
      description: "A small invoice from an approved vendor goes straight to payment.",
      input: {
        vendor: "Copperleaf Office Supply",
        attachment: "CO-2041.pdf",
        receivedAt: "2026-12-02T08:30:00Z",
        text: invoiceText([
          "Copperleaf Office Supply",
          "Invoice number: CO-2041",
          "Total: 1,240.00 EUR",
          "Due date: 2026-12-30",
        ]),
      },
      expected: "succeeded",
    },
    {
      id: "large-with-po",
      label: "Hosting, 12,400 EUR with PO",
      description: "A large invoice is approved because an open purchase order covers it.",
      input: {
        vendor: "Brightline Cloud Hosting",
        attachment: "BCH-88812.pdf",
        receivedAt: "2026-12-02T08:45:00Z",
        text: invoiceText([
          "Brightline Cloud Hosting",
          "Invoice no: BCH-88812",
          "Reference PO-7781",
          "Amount due: 12,400.00 EUR",
          "Due: 2026-12-16",
        ]),
      },
      expected: "succeeded",
    },
    {
      id: "large-no-po",
      label: "Legal, 8,750 EUR without PO",
      description: "A large invoice with no purchase order is rejected at approval.",
      input: {
        vendor: "Harbor & Finch Legal",
        attachment: "HF-0193.pdf",
        receivedAt: "2026-12-02T09:05:00Z",
        text: invoiceText([
          "Harbor & Finch Legal",
          "Invoice number: HF-0193",
          "Total: 8,750.00 EUR",
          "Due date: 2027-01-01",
        ]),
      },
      expected: "failed",
    },
    {
      id: "blocked-vendor",
      label: "Blocked vendor",
      description: "The vendor is blocked in the ERP, so the run stops before any payment.",
      input: {
        vendor: "Quillon Print Works",
        attachment: "QP-5520.pdf",
        receivedAt: "2026-12-02T09:20:00Z",
        text: invoiceText(["Quillon Print Works", "Invoice number: QP-5520", "Total: 640.00 EUR"]),
      },
      expected: "failed",
    },
    {
      id: "unreadable",
      label: "Unreadable invoice",
      description: "The invoice text has no total, so extraction fails.",
      input: {
        vendor: "Copperleaf Office Supply",
        attachment: "scan-0042.pdf",
        receivedAt: "2026-12-02T09:31:00Z",
        text: invoiceText(["Copperleaf Office Supply", "Invoice number: CO-2050", "Thank you!"]),
      },
      expected: "failed",
    },
    {
      id: "payments-outage",
      label: "Payment provider times out",
      description: "Payments fails once with a 503; the retry succeeds.",
      input: {
        vendor: "Copperleaf Office Supply",
        attachment: "CO-2047.pdf",
        receivedAt: "2026-12-02T10:10:00Z",
        text: invoiceText([
          "Copperleaf Office Supply",
          "Invoice number: CO-2047",
          "Total: 310.50 EUR",
          "Due date: 2026-12-31",
        ]),
      },
      faults: { "payment.schedule": 1 },
      expected: "succeeded",
    },
  ],
};

/* ── 3. Support ticket classification ────────────────────────────────── */

const tickets: WorkflowTemplate = {
  id: "tickets",
  name: "Support ticket classification",
  summary:
    "Classifies each ticket with keyword rules, escalates urgent ones, routes the rest by category, flags low-confidence results for review and acknowledges the customer.",
  workflow: {
    id: "tickets",
    name: "Support ticket classification",
    description: "Tickets reach the right queue with the right priority.",
    nodes: [
      {
        id: "ticket",
        type: "trigger.ticket",
        label: "Ticket created",
        position: { x: col(0), y: 180 },
        config: { channel: "any" },
      },
      {
        id: "classify",
        type: "ticket.classify",
        label: "Classify ticket",
        position: { x: col(1), y: 180 },
        config: { text: "{{trigger.subject}} {{trigger.body}}" },
        errorPolicy: { retries: 0, onError: "continue" },
      },
      {
        id: "is-urgent",
        type: "condition.if",
        label: "Urgent?",
        position: { x: col(2), y: 110 },
        config: { field: "classification.priority", operator: "equals", value: "urgent" },
      },
      {
        id: "page-on-call",
        type: "chat.notify",
        label: "Alert on-call engineer",
        position: { x: col(3), y: 30 },
        config: {
          channel: "#support-urgent",
          message: "Urgent ticket {{trigger.ticketId}}: {{trigger.subject}}",
        },
      },
      {
        id: "route-tier-2",
        type: "ticket.route",
        label: "Route to tier 2",
        position: { x: col(4), y: 30 },
        config: { queue: "Support · tier 2" },
      },
      {
        id: "route-category",
        type: "ticket.route",
        label: "Route by category",
        position: { x: col(3), y: 190 },
        config: { queue: "by-category" },
      },
      {
        id: "acknowledge",
        type: "email.send",
        label: "Acknowledge customer",
        position: { x: col(5), y: 110 },
        config: {
          to: "{{trigger.email}}",
          subject: "We received your request {{trigger.ticketId}}",
          body: "",
        },
      },
      {
        id: "low-confidence",
        type: "condition.if",
        label: "Low confidence?",
        position: { x: col(2), y: 390 },
        config: { field: "classification.confidence", operator: "less_than", value: "0.6" },
      },
      {
        id: "flag-review",
        type: "ticket.tag",
        label: "Flag for human review",
        position: { x: col(3), y: 390 },
        config: { tags: "needs-review, auto-classified" },
      },
    ],
    edges: [
      { id: "e-ticket-classify", source: "ticket", sourcePort: "out", target: "classify" },
      { id: "e-classify-urgent", source: "classify", sourcePort: "out", target: "is-urgent" },
      { id: "e-urgent-page", source: "is-urgent", sourcePort: "true", target: "page-on-call" },
      { id: "e-page-tier2", source: "page-on-call", sourcePort: "out", target: "route-tier-2" },
      { id: "e-urgent-route", source: "is-urgent", sourcePort: "false", target: "route-category" },
      { id: "e-tier2-ack", source: "route-tier-2", sourcePort: "out", target: "acknowledge" },
      { id: "e-route-ack", source: "route-category", sourcePort: "out", target: "acknowledge" },
      { id: "e-classify-conf", source: "classify", sourcePort: "out", target: "low-confidence" },
      { id: "e-conf-flag", source: "low-confidence", sourcePort: "true", target: "flag-review" },
    ],
  },
  scenarios: [
    {
      id: "billing",
      label: "Double charge",
      description: "A clear billing question goes to the billing desk.",
      input: {
        ticketId: "T-1042",
        channel: "email",
        email: "noor.haddad@example.com",
        subject: "Charged twice for my invoice",
        body: "Hi, I was charged twice for invoice 4471 this month. Can you refund one payment?",
        receivedAt: "2026-12-02T08:12:00Z",
      },
      expected: "succeeded",
    },
    {
      id: "outage",
      label: "Dashboard outage",
      description: "An outage report is urgent: on-call is alerted and tier 2 takes it.",
      input: {
        ticketId: "T-1043",
        channel: "web",
        email: "ops@example.org",
        subject: "Dashboard down for all users",
        body: "Since 08:10 the dashboard returns error 500 for all users in our team.",
        receivedAt: "2026-12-02T08:16:00Z",
      },
      expected: "succeeded",
    },
    {
      id: "ambiguous",
      label: "Mixed signals",
      description: "The ticket matches several categories, so it is flagged for human review.",
      input: {
        ticketId: "T-1044",
        channel: "email",
        email: "j.lindqvist@example.com",
        subject: "Login problem",
        body: "Since yesterday my login shows an error and I can't find my invoice.",
        receivedAt: "2026-12-02T09:03:00Z",
      },
      expected: "succeeded",
    },
    {
      id: "empty",
      label: "Empty message",
      description:
        "The ticket has no body. Classification fails but is set to continue, so the ticket still reaches a queue.",
      input: {
        ticketId: "T-1045",
        channel: "web",
        email: "a.mensah@example.com",
        subject: "Help",
        body: "",
        receivedAt: "2026-12-02T09:30:00Z",
      },
      expected: "completed_with_errors",
    },
  ],
};

export const templates: readonly WorkflowTemplate[] = [onboarding, invoices, tickets];

export const getTemplate = (id: string) => templates.find((t) => t.id === id);

/** Scenarios usable with a workflow: those of the template whose trigger it uses. */
export function scenariosFor(triggerType: string | undefined): Scenario[] {
  const template = templates.find((t) =>
    t.workflow.nodes.some((n) => n.type === triggerType && n.type.startsWith("trigger.")),
  );
  return template?.scenarios ?? [];
}
