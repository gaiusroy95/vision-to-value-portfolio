/**
 * Synthetic reference data for the simulated integrations.
 * Every company, person and address is invented; email addresses use the
 * reserved example.com / example.org domains (RFC 2606).
 */

export const TEAMS = {
  "account-management": {
    label: "Account management",
    members: ["Mara Lind", "Jonas Ferrer", "Aiko Brandt"],
  },
  "support-tier-1": { label: "Support · tier 1", members: ["Lena Okafor", "Tom Varga"] },
  "support-tier-2": { label: "Support · tier 2", members: ["Ilse Moreau", "Ravi Castell"] },
  finance: { label: "Finance", members: ["Petra Vos", "Owen Hale"] },
} as const;

export type TeamId = keyof typeof TEAMS;

/** Vendor master data for the simulated ERP. */
export const VENDORS: readonly {
  id: string;
  name: string;
  status: "approved" | "blocked";
  paymentTermsDays: number;
}[] = [
  { id: "V-1001", name: "Copperleaf Office Supply", status: "approved", paymentTermsDays: 30 },
  { id: "V-1002", name: "Brightline Cloud Hosting", status: "approved", paymentTermsDays: 14 },
  { id: "V-1003", name: "Harbor & Finch Legal", status: "approved", paymentTermsDays: 30 },
  { id: "V-1004", name: "Quillon Print Works", status: "blocked", paymentTermsDays: 30 },
];

/** Open purchase orders the simulated approval check can match. */
export const PURCHASE_ORDERS: readonly { po: string; vendorId: string; amount: number }[] = [
  { po: "PO-7781", vendorId: "V-1002", amount: 15_000 },
  { po: "PO-7790", vendorId: "V-1003", amount: 9_000 },
];

/** Keyword rules for the ticket classifier. Deterministic, inspectable. */
export const TICKET_RULES: readonly { category: string; label: string; keywords: string[] }[] = [
  {
    category: "billing",
    label: "Billing",
    keywords: ["invoice", "refund", "charged", "charge", "payment", "billing", "price", "vat"],
  },
  {
    category: "technical",
    label: "Technical",
    keywords: ["error", "crash", "bug", "outage", "down", "broken", "timeout", "500", "sync"],
  },
  {
    category: "account",
    label: "Account",
    keywords: ["password", "login", "account", "access", "locked", "cancel", "delete", "email"],
  },
];

/** Words that make a ticket urgent regardless of category. */
export const URGENT_KEYWORDS = ["outage", "down", "urgent", "production", "all users", "data loss"];
