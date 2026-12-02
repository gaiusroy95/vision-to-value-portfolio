import { type ConfigValue, type NodeKind, type PortId, type WorkflowNode } from "./model";
import {
  addDays,
  formatValue,
  getPath,
  hash,
  interpolate,
  isEmail,
  maskEmail,
  type RunData,
} from "./paths";
import {
  PURCHASE_ORDERS,
  TEAMS,
  type TeamId,
  TICKET_RULES,
  URGENT_KEYWORDS,
  VENDORS,
} from "./sample-data";

/**
 * Node catalog: every step type the engine can run.
 *
 * Executors are pure functions of (config, run data). They never touch the
 * network, the clock or randomness, so every run is reproducible. Steps that
 * stand in for an external service name it in `integration`; the UI labels
 * those as simulated, and their log lines say what would have happened.
 */

export type FieldKind = "text" | "template" | "path" | "number" | "select";

export interface ConfigField {
  key: string;
  label: string;
  kind: FieldKind;
  required: boolean;
  help?: string;
  options?: readonly { value: string; label: string }[];
  min?: number;
  max?: number;
  multiline?: boolean;
}

export interface StepError {
  code: string;
  message: string;
  /** Transient errors (timeouts, 503s) are retried; permanent ones are not. */
  transient: boolean;
}

export interface ExecInput {
  node: WorkflowNode;
  config: Record<string, ConfigValue>;
  data: RunData;
}

export type ExecResult =
  | { ok: true; port?: PortId; output?: RunData; logs: string[] }
  | { ok: false; error: StepError; logs: string[] };

export interface NodeDefinition {
  type: string;
  kind: NodeKind;
  title: string;
  summary: string;
  /** Name of the external service this step simulates, or null for pure logic. */
  integration: string | null;
  /** Top-level run-data key this step writes (used to validate references). */
  writes: string | null;
  /** Run-data keys read implicitly (not through a config field). Validated like references. */
  requires?: readonly string[];
  /** Modelled latency of the simulated service, in ms. Never real time. */
  latencyMs: number;
  ports: readonly PortId[];
  fields: readonly ConfigField[];
  defaults: Record<string, ConfigValue>;
  execute: (input: ExecInput) => ExecResult;
}

/* ── Helpers ─────────────────────────────────────────────────────────── */

const fail = (code: string, message: string, logs: string[] = []): ExecResult => ({
  ok: false,
  error: { code, message, transient: false },
  logs,
});

type Resolved = { ok: true; value: string } | { ok: false; result: ExecResult };

/** Interpolate a template field; a missing value is a permanent error. */
function resolve(input: ExecInput, key: string): Resolved {
  const template = String(input.config[key] ?? "");
  const result = interpolate(template, input.data);
  return result.ok
    ? { ok: true, value: result.text.trim() }
    : {
        ok: false,
        result: fail("missing_value", `No value at "${result.missing}" for ${key}.`),
      };
}

const read = (input: ExecInput, key: string) =>
  getPath(input.data, String(input.config[key] ?? ""));

const money = (amount: number, currency: string) =>
  `${amount.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

const teamOptions = Object.entries(TEAMS).map(([value, team]) => ({ value, label: team.label }));

/* ── Triggers ────────────────────────────────────────────────────────── */

const formTrigger: NodeDefinition = {
  type: "trigger.form",
  kind: "trigger",
  title: "Form submitted",
  summary: "Starts when someone submits the signup form.",
  integration: "Signup form",
  writes: "trigger",
  latencyMs: 40,
  ports: ["out"],
  fields: [{ key: "form", label: "Form name", kind: "text", required: true }],
  defaults: { form: "Website signup" },
  execute: ({ config, data }) => {
    const email = getPath(data, "trigger.email");
    return {
      ok: true,
      logs: [
        `Submission received on "${config.form}" from ${typeof email === "string" && email ? maskEmail(email) : "an unknown sender"}.`,
      ],
    };
  },
};

const inboxTrigger: NodeDefinition = {
  type: "trigger.inbox",
  kind: "trigger",
  title: "Invoice received",
  summary: "Starts when an invoice arrives in the accounts-payable inbox.",
  integration: "Mail inbox",
  writes: "trigger",
  latencyMs: 60,
  ports: ["out"],
  fields: [{ key: "mailbox", label: "Mailbox", kind: "text", required: true }],
  defaults: { mailbox: "invoices@example.com" },
  execute: ({ config, data }) => ({
    ok: true,
    logs: [
      `Invoice "${formatValue(getPath(data, "trigger.attachment") ?? "attachment")}" received in ${config.mailbox}.`,
    ],
  }),
};

const ticketTrigger: NodeDefinition = {
  type: "trigger.ticket",
  kind: "trigger",
  title: "Ticket created",
  summary: "Starts when a customer opens a support ticket.",
  integration: "Helpdesk",
  writes: "trigger",
  latencyMs: 40,
  ports: ["out"],
  fields: [
    {
      key: "channel",
      label: "Channel",
      kind: "select",
      required: true,
      options: [
        { value: "any", label: "Any channel" },
        { value: "email", label: "Email" },
        { value: "web", label: "Web form" },
      ],
    },
  ],
  defaults: { channel: "any" },
  execute: ({ data }) => ({
    ok: true,
    logs: [
      `Ticket ${formatValue(getPath(data, "trigger.ticketId") ?? "")} opened via ${formatValue(getPath(data, "trigger.channel") ?? "unknown channel")}.`,
    ],
  }),
};

/* ── Actions: data and people ────────────────────────────────────────── */

const requireFields: NodeDefinition = {
  type: "data.require",
  kind: "action",
  title: "Check required fields",
  summary: "Stops bad data early: every listed field must be present, emails well-formed.",
  integration: null,
  writes: null,
  latencyMs: 10,
  ports: ["out"],
  fields: [
    {
      key: "fields",
      label: "Required fields",
      kind: "text",
      required: true,
      help: "Comma-separated data paths, e.g. trigger.email, trigger.name",
    },
  ],
  defaults: { fields: "trigger.email, trigger.name" },
  execute: ({ config, data }) => {
    const paths = String(config.fields)
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    for (const path of paths) {
      const value = getPath(data, path);
      if (value === undefined || value === null || String(value).trim() === "") {
        return fail("invalid_input", `Missing required field ${path}.`);
      }
      if (/email$/i.test(path) && !isEmail(String(value))) {
        return fail("invalid_input", `${path} is not a valid email address.`);
      }
    }
    return { ok: true, logs: [`${paths.length} required field(s) present and well-formed.`] };
  },
};

const crmUpsert: NodeDefinition = {
  type: "crm.upsert",
  kind: "action",
  title: "Create CRM contact",
  summary: "Creates or updates the contact in the CRM.",
  integration: "CRM",
  writes: "crm",
  latencyMs: 320,
  ports: ["out"],
  fields: [
    { key: "email", label: "Email", kind: "template", required: true },
    { key: "name", label: "Name", kind: "template", required: true },
    { key: "company", label: "Company", kind: "template", required: false },
  ],
  defaults: {
    email: "{{trigger.email}}",
    name: "{{trigger.name}}",
    company: "{{trigger.company}}",
  },
  execute: (input) => {
    const email = resolve(input, "email");
    if (!email.ok) return email.result;
    const name = resolve(input, "name");
    if (!name.ok) return name.result;
    const company = String(input.config.company ?? "").trim() ? resolve(input, "company") : null;
    if (company && !company.ok) return company.result;
    const contactId = `C-${hash(email.value.toLowerCase())}`;
    return {
      ok: true,
      output: {
        crm: { contactId, email: email.value, name: name.value, company: company?.value ?? null },
      },
      logs: [`Contact ${contactId} saved for ${name.value} (${maskEmail(email.value)}).`],
    };
  },
};

const assignOwner: NodeDefinition = {
  type: "team.assign",
  kind: "action",
  title: "Assign owner",
  summary: "Picks an owner from a team. The same key always gets the same person.",
  integration: null,
  writes: "assignment",
  latencyMs: 30,
  ports: ["out"],
  fields: [
    { key: "team", label: "Team", kind: "select", required: true, options: teamOptions },
    {
      key: "key",
      label: "Assignment key",
      kind: "template",
      required: true,
      help: "Hashed to choose an owner, so assignments are stable.",
    },
  ],
  defaults: { team: "account-management", key: "{{trigger.email}}" },
  execute: (input) => {
    const key = resolve(input, "key");
    if (!key.ok) return key.result;
    const team = TEAMS[input.config.team as TeamId];
    if (!team) return fail("invalid_config", `Unknown team "${input.config.team}".`);
    const owner = team.members[parseInt(hash(key.value), 36) % team.members.length]!;
    return {
      ok: true,
      output: { assignment: { team: input.config.team, teamLabel: team.label, owner } },
      logs: [`Assigned to ${owner} (${team.label}).`],
    };
  },
};

/* ── Actions: messages ───────────────────────────────────────────────── */

const sendEmail: NodeDefinition = {
  type: "email.send",
  kind: "action",
  title: "Send email",
  summary: "Composes an email. In this demonstration nothing is ever sent.",
  integration: "Email",
  writes: "email",
  latencyMs: 450,
  ports: ["out"],
  fields: [
    { key: "to", label: "To", kind: "template", required: true },
    { key: "subject", label: "Subject", kind: "template", required: true },
    { key: "body", label: "Message", kind: "template", required: false, multiline: true },
  ],
  defaults: { to: "{{trigger.email}}", subject: "Hello {{trigger.name}}", body: "" },
  execute: (input) => {
    const to = resolve(input, "to");
    if (!to.ok) return to.result;
    if (!isEmail(to.value))
      return fail("invalid_recipient", `"${to.value}" is not an email address.`);
    const subject = resolve(input, "subject");
    if (!subject.ok) return subject.result;
    if (String(input.config.body ?? "").trim()) {
      const body = resolve(input, "body");
      if (!body.ok) return body.result;
    }
    const messageId = `SIM-${hash(`${to.value}|${subject.value}`)}`;
    return {
      ok: true,
      output: { email: { messageId, to: to.value, subject: subject.value, sent: false } },
      logs: [`Not sent. Would deliver "${subject.value}" to ${maskEmail(to.value)}.`],
    };
  },
};

const notifyChat: NodeDefinition = {
  type: "chat.notify",
  kind: "action",
  title: "Post team message",
  summary: "Posts a message to a team chat channel.",
  integration: "Team chat",
  writes: "notification",
  latencyMs: 210,
  ports: ["out"],
  fields: [
    { key: "channel", label: "Channel", kind: "text", required: true, help: "Starts with #" },
    { key: "message", label: "Message", kind: "template", required: true, multiline: true },
  ],
  defaults: { channel: "#general", message: "" },
  execute: (input) => {
    const channel = String(input.config.channel).trim();
    if (!/^#[a-z0-9-]+$/.test(channel)) {
      return fail("invalid_config", `Channel "${channel}" must look like #team-name.`);
    }
    const message = resolve(input, "message");
    if (!message.ok) return message.result;
    return {
      ok: true,
      output: { notification: { channel, message: message.value, posted: false } },
      logs: [`Not posted. Would post to ${channel}: "${message.value}"`],
    };
  },
};

const createTask: NodeDefinition = {
  type: "task.create",
  kind: "action",
  title: "Create task",
  summary: "Creates a follow-up task with a due date.",
  integration: "Task tracker",
  writes: "task",
  latencyMs: 180,
  ports: ["out"],
  fields: [
    { key: "title", label: "Title", kind: "template", required: true },
    { key: "dueInDays", label: "Due in (days)", kind: "number", required: true, min: 0, max: 60 },
    { key: "assignee", label: "Assignee", kind: "template", required: false },
  ],
  defaults: { title: "", dueInDays: 3, assignee: "" },
  execute: (input) => {
    const title = resolve(input, "title");
    if (!title.ok) return title.result;
    const assignee = String(input.config.assignee ?? "").trim() ? resolve(input, "assignee") : null;
    if (assignee && !assignee.ok) return assignee.result;
    const received = getPath(input.data, "trigger.receivedAt");
    const due = addDays(String(received ?? ""), Number(input.config.dueInDays));
    if (!due) return fail("missing_value", 'No valid date at "trigger.receivedAt".');
    const id = `T-${hash(`${title.value}|${due}`)}`;
    return {
      ok: true,
      output: { task: { id, title: title.value, due, assignee: assignee?.value ?? null } },
      logs: [`Task ${id} "${title.value}" due ${due}${assignee ? ` for ${assignee.value}` : ""}.`],
    };
  },
};

/* ── Actions: invoices ───────────────────────────────────────────────── */

const extractInvoice: NodeDefinition = {
  type: "invoice.extract",
  kind: "action",
  title: "Extract invoice fields",
  summary: "Reads invoice number, total, currency, due date and PO from the invoice text.",
  integration: null,
  writes: "invoice",
  latencyMs: 380,
  ports: ["out"],
  fields: [
    { key: "source", label: "Invoice text from", kind: "path", required: true },
    {
      key: "currency",
      label: "Default currency",
      kind: "select",
      required: true,
      options: [
        { value: "EUR", label: "EUR" },
        { value: "USD", label: "USD" },
        { value: "GBP", label: "GBP" },
      ],
    },
  ],
  defaults: { source: "trigger.text", currency: "EUR" },
  execute: (input) => {
    const text = read(input, "source");
    if (typeof text !== "string" || !text.trim()) {
      return fail("missing_value", `No invoice text at "${input.config.source}".`);
    }
    const number = /invoice\s*(?:number|no\.?)?\s*[:#]\s*([A-Z0-9-]+)/i.exec(text)?.[1];
    const total = /(?:total|amount due)\s*:?\s*([\d.,]+)\s*(EUR|USD|GBP)?/i.exec(text);
    if (!number) return fail("extraction_failed", "Could not find an invoice number.");
    const amount = total ? Number(total[1]!.replace(/,/g, "")) : Number.NaN;
    if (!Number.isFinite(amount) || amount <= 0) {
      return fail("extraction_failed", `Could not find a total amount on ${number}.`);
    }
    const currency = (total?.[2] ?? String(input.config.currency)).toUpperCase();
    const dueDate = /due(?:\s*date)?\s*:?\s*(\d{4}-\d{2}-\d{2})/i.exec(text)?.[1] ?? null;
    const po = /\b(PO-\d{3,})\b/.exec(text)?.[1] ?? null;
    return {
      ok: true,
      output: { invoice: { number, amount, currency, dueDate, po } },
      logs: [
        `Extracted ${number}: ${money(amount, currency)}, ${dueDate ? `due ${dueDate}` : "no due date"}, ${po ?? "no PO"}.`,
      ],
    };
  },
};

const verifyVendor: NodeDefinition = {
  type: "vendor.verify",
  kind: "action",
  title: "Verify vendor",
  summary: "Looks the vendor up in the ERP and stops if it is unknown or blocked.",
  integration: "ERP",
  writes: "vendor",
  latencyMs: 240,
  ports: ["out"],
  fields: [{ key: "vendor", label: "Vendor name", kind: "template", required: true }],
  defaults: { vendor: "{{trigger.vendor}}" },
  execute: (input) => {
    const name = resolve(input, "vendor");
    if (!name.ok) return name.result;
    const vendor = VENDORS.find((v) => v.name.toLowerCase() === name.value.toLowerCase());
    if (!vendor) return fail("unknown_vendor", `"${name.value}" is not in the vendor master.`);
    if (vendor.status === "blocked") {
      return fail("vendor_blocked", `${vendor.name} (${vendor.id}) is blocked for payment.`);
    }
    return {
      ok: true,
      output: { vendor: { ...vendor } },
      logs: [`${vendor.name} is approved as ${vendor.id}, terms ${vendor.paymentTermsDays} days.`],
    };
  },
};

const requestApproval: NodeDefinition = {
  type: "approval.request",
  kind: "action",
  title: "Request approval",
  summary:
    "Approves when an open purchase order from the same vendor covers the amount. Decided by rule; no person is asked.",
  integration: "Approvals",
  writes: "approval",
  requires: ["invoice", "vendor"],
  latencyMs: 600,
  ports: ["out"],
  fields: [
    {
      key: "approver",
      label: "Approver role",
      kind: "select",
      required: true,
      options: [
        { value: "Finance manager", label: "Finance manager" },
        { value: "CFO", label: "CFO" },
      ],
    },
  ],
  defaults: { approver: "Finance manager" },
  execute: (input) => {
    const po = getPath(input.data, "invoice.po");
    const amount = Number(getPath(input.data, "invoice.amount"));
    const vendorId = getPath(input.data, "vendor.id");
    if (typeof po !== "string" || !po) {
      return fail("approval_rejected", "Rejected: the invoice has no purchase order number.");
    }
    const order = PURCHASE_ORDERS.find((o) => o.po === po);
    if (!order || order.vendorId !== vendorId) {
      return fail("approval_rejected", `Rejected: ${po} is not an open order for this vendor.`);
    }
    if (amount > order.amount) {
      return fail("approval_rejected", `Rejected: the amount exceeds ${po} (${order.amount}).`);
    }
    const reference = `APR-${hash(`${po}|${amount}`)}`;
    return {
      ok: true,
      output: { approval: { status: "approved", approver: input.config.approver, reference } },
      logs: [`Approved by rule as ${reference}: ${po} covers the amount. No person was asked.`],
    };
  },
};

const schedulePayment: NodeDefinition = {
  type: "payment.schedule",
  kind: "action",
  title: "Schedule payment",
  summary: "Schedules the payment. In this demonstration no money ever moves.",
  integration: "Payments",
  writes: "payment",
  latencyMs: 520,
  ports: ["out"],
  fields: [
    { key: "amount", label: "Amount from", kind: "path", required: true },
    { key: "currency", label: "Currency from", kind: "path", required: true },
    { key: "payOn", label: "Pay on (date) from", kind: "path", required: true },
    {
      key: "limit",
      label: "Single-payment limit",
      kind: "number",
      required: true,
      min: 1,
      max: 1_000_000,
    },
  ],
  defaults: {
    amount: "invoice.amount",
    currency: "invoice.currency",
    payOn: "invoice.dueDate",
    limit: 20_000,
  },
  execute: (input) => {
    const amount = Number(read(input, "amount"));
    const currency = String(read(input, "currency") ?? "");
    if (!Number.isFinite(amount) || amount <= 0) {
      return fail("invalid_amount", `No positive amount at "${input.config.amount}".`);
    }
    if (amount > Number(input.config.limit)) {
      return fail(
        "limit_exceeded",
        `${money(amount, currency)} is above the single-payment limit of ${input.config.limit}.`,
      );
    }
    const payOn = read(input, "payOn");
    const date =
      typeof payOn === "string" && payOn
        ? payOn
        : addDays(String(getPath(input.data, "trigger.receivedAt") ?? ""), 30);
    if (!date) return fail("missing_value", "No payment date available.");
    const id = `PAY-${hash(`${amount}|${currency}|${date}`)}`;
    return {
      ok: true,
      output: { payment: { id, amount, currency, scheduledFor: date, moneyMoved: false } },
      logs: [`No money moved. Would schedule ${money(amount, currency)} for ${date} as ${id}.`],
    };
  },
};

/* ── Actions: support ────────────────────────────────────────────────── */

const classifyTicket: NodeDefinition = {
  type: "ticket.classify",
  kind: "action",
  title: "Classify ticket",
  summary: "Keyword rules assign a category, priority and confidence. No AI model is used.",
  integration: null,
  writes: "classification",
  latencyMs: 90,
  ports: ["out"],
  fields: [{ key: "text", label: "Text to classify", kind: "template", required: true }],
  defaults: { text: "{{trigger.subject}} {{trigger.body}}" },
  execute: (input) => {
    const text = resolve(input, "text");
    if (!text.ok) return text.result;
    const lower = ` ${text.value.toLowerCase()} `;
    const has = (keyword: string) =>
      new RegExp(`[^a-z0-9]${keyword.replace(/\s+/g, "\\s+")}[^a-z0-9]`).test(lower);
    const scored = TICKET_RULES.map((rule) => ({
      rule,
      matched: rule.keywords.filter(has),
    })).sort((a, b) => b.matched.length - a.matched.length);
    const total = scored.reduce((n, s) => n + s.matched.length, 0);
    const top = scored[0]!;
    const category = total > 0 ? top.rule.category : "general";
    const label = total > 0 ? top.rule.label : "General";
    const confidence = total > 0 ? Math.round((top.matched.length / total) * 100) / 100 : 0;
    const urgent = URGENT_KEYWORDS.filter(has);
    const priority = urgent.length > 0 ? "urgent" : category === "technical" ? "high" : "normal";
    return {
      ok: true,
      output: {
        classification: { category, label, priority, confidence, matched: top.matched, urgent },
      },
      logs: [
        `${label}, ${priority} priority, confidence ${confidence.toFixed(2)}${top.matched.length ? ` (matched: ${top.matched.join(", ")})` : " (no keywords matched)"}.`,
      ],
    };
  },
};

const QUEUES: Record<string, string> = {
  billing: "Billing desk",
  technical: "Support · tier 2",
  account: "Support · tier 1",
  general: "Support · tier 1",
};

const routeTicket: NodeDefinition = {
  type: "ticket.route",
  kind: "action",
  title: "Route to queue",
  summary: "Moves the ticket to a helpdesk queue, by category or to a fixed queue.",
  integration: "Helpdesk",
  writes: "routing",
  latencyMs: 140,
  ports: ["out"],
  fields: [
    {
      key: "queue",
      label: "Queue",
      kind: "select",
      required: true,
      options: [
        { value: "by-category", label: "By category" },
        { value: "Support · tier 1", label: "Support · tier 1" },
        { value: "Support · tier 2", label: "Support · tier 2" },
        { value: "Billing desk", label: "Billing desk" },
      ],
    },
  ],
  defaults: { queue: "by-category" },
  execute: (input) => {
    const logs: string[] = [];
    let queue = String(input.config.queue);
    if (queue === "by-category") {
      const category = getPath(input.data, "classification.category");
      if (typeof category !== "string") {
        logs.push("No classification available; using the general queue.");
      }
      queue = QUEUES[typeof category === "string" ? category : "general"] ?? QUEUES.general!;
    }
    logs.push(`Ticket ${formatValue(getPath(input.data, "trigger.ticketId") ?? "")} → ${queue}.`);
    return { ok: true, output: { routing: { queue } }, logs };
  },
};

const tagTicket: NodeDefinition = {
  type: "ticket.tag",
  kind: "action",
  title: "Add tags",
  summary: "Adds tags to the ticket.",
  integration: "Helpdesk",
  writes: "tags",
  latencyMs: 70,
  ports: ["out"],
  fields: [{ key: "tags", label: "Tags", kind: "text", required: true, help: "Comma-separated" }],
  defaults: { tags: "" },
  execute: (input) => {
    const tags = String(input.config.tags)
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    return { ok: true, output: { tags: { applied: tags } }, logs: [`Tagged: ${tags.join(", ")}.`] };
  },
};

/* ── Condition ───────────────────────────────────────────────────────── */

export const OPERATORS = [
  { value: "equals", label: "equals" },
  { value: "not_equals", label: "does not equal" },
  { value: "greater_than", label: "is greater than" },
  { value: "less_than", label: "is less than" },
  { value: "contains", label: "contains" },
  { value: "exists", label: "has a value" },
] as const;

const asNumber = (value: unknown) => {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return Number.NaN;
};

const condition: NodeDefinition = {
  type: "condition.if",
  kind: "condition",
  title: "If / else",
  summary: "Compares a value and continues on the true or false branch.",
  integration: null,
  writes: null,
  latencyMs: 5,
  ports: ["true", "false"],
  fields: [
    { key: "field", label: "Field", kind: "path", required: true },
    { key: "operator", label: "Operator", kind: "select", required: true, options: OPERATORS },
    {
      key: "value",
      label: "Value",
      kind: "text",
      required: false,
      help: "Not used by “has a value”.",
    },
  ],
  defaults: { field: "trigger.email", operator: "exists", value: "" },
  execute: ({ config, data }) => {
    const field = String(config.field);
    const operator = String(config.operator);
    const actual = getPath(data, field);
    const expected = String(config.value ?? "");
    const present = actual !== undefined && actual !== null && actual !== "";
    let result: boolean;
    switch (operator) {
      case "exists":
        result = present;
        break;
      case "equals":
      case "not_equals": {
        const a = asNumber(actual);
        const b = asNumber(expected);
        const same =
          Number.isFinite(a) && Number.isFinite(b)
            ? a === b
            : present && formatValue(actual).toLowerCase() === expected.toLowerCase();
        result = operator === "equals" ? same : !same;
        break;
      }
      case "greater_than":
      case "less_than": {
        const a = asNumber(actual);
        const b = asNumber(expected);
        if (!present) {
          result = false; // No value can't be greater or less than anything.
          break;
        }
        if (!Number.isFinite(a) || !Number.isFinite(b)) {
          return fail("not_a_number", `Cannot compare "${formatValue(actual)}" as a number.`);
        }
        result = operator === "greater_than" ? a > b : a < b;
        break;
      }
      case "contains":
        result = present && formatValue(actual).toLowerCase().includes(expected.toLowerCase());
        break;
      default:
        return fail("invalid_config", `Unknown operator "${operator}".`);
    }
    const label = OPERATORS.find((o) => o.value === operator)?.label ?? operator;
    const shown = present ? formatValue(actual) : "no value";
    return {
      ok: true,
      port: result ? "true" : "false",
      logs: [
        `${field} (${shown}) ${label}${operator === "exists" ? "" : ` ${expected}`} → ${result}.`,
      ],
    };
  },
};

/* ── Registry ────────────────────────────────────────────────────────── */

export const catalog: readonly NodeDefinition[] = [
  formTrigger,
  inboxTrigger,
  ticketTrigger,
  requireFields,
  crmUpsert,
  assignOwner,
  sendEmail,
  notifyChat,
  createTask,
  extractInvoice,
  verifyVendor,
  requestApproval,
  schedulePayment,
  classifyTicket,
  routeTicket,
  tagTicket,
  condition,
];

const byType = new Map(catalog.map((definition) => [definition.type, definition]));

export const getDefinition = (type: string) => byType.get(type);

export const kindOf = (type: string): NodeKind | undefined => byType.get(type)?.kind;
