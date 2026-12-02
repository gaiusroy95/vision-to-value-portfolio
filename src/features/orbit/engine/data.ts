import { seeded } from "@/lib/utils/seeded";

/**
 * Orbit sample data: 24 synthetic B2B accounts with deals, generated from a
 * fixed seed. Every company and person is invented; emails use example.com.
 * "Today" is fixed so the analytics never drift between visits.
 */

export const TODAY = "2026-12-02";

export const STAGES = [
  { id: "lead", label: "Lead", probability: 0.1, open: true },
  { id: "qualified", label: "Qualified", probability: 0.25, open: true },
  { id: "proposal", label: "Proposal", probability: 0.5, open: true },
  { id: "negotiation", label: "Negotiation", probability: 0.75, open: true },
  { id: "won", label: "Won", probability: 1, open: false },
  { id: "lost", label: "Lost", probability: 0, open: false },
] as const;

export type StageId = (typeof STAGES)[number]["id"];
export const OPEN_STAGES = STAGES.filter((s) => s.open).map((s) => s.id);

export const OWNERS = ["Mara Lind", "Jonas Ferrer", "Aiko Brandt", "Tom Varga"] as const;
export type Owner = (typeof OWNERS)[number];

export const SEGMENTS = ["SMB", "Mid-market", "Enterprise"] as const;
export type Segment = (typeof SEGMENTS)[number];

export interface Deal {
  id: string;
  accountId: string;
  title: string;
  stage: StageId;
  /** Annual contract value, whole euros. */
  value: number;
  createdAt: string;
  expectedClose: string;
  /** Set when won or lost. */
  closedAt: string | null;
}

export interface Note {
  id: string;
  date: string;
  author: string;
  text: string;
}

export interface Account {
  id: string;
  name: string;
  industry: string;
  segment: Segment;
  country: string;
  owner: Owner;
  contact: { name: string; role: string; email: string };
  since: string;
  notes: Note[];
}

export interface OrbitData {
  accounts: Account[];
  deals: Deal[];
}

const PREFIX = [
  "North",
  "Copper",
  "Brightmoor",
  "Kestrel",
  "Halden",
  "Lumen",
  "Quarry",
  "Tidewater",
  "Alder",
  "Juniper",
  "Marlow",
  "Stonebridge",
  "Fernhill",
  "Orchard",
  "Larkspur",
  "Wexford",
  "Cobalt",
  "Redfern",
  "Ashby",
  "Pinecrest",
  "Saltmarsh",
  "Greyhaven",
  "Willowby",
  "Thornfield",
];
const SUFFIX = [
  "Logistics",
  "Analytics",
  "Studio",
  "Health",
  "Foods",
  "Robotics",
  "Legal",
  "Energy",
  "Retail",
  "Labs",
  "Freight",
  "Clinics",
];
const INDUSTRY: Record<string, string> = {
  Logistics: "Logistics",
  Freight: "Logistics",
  Analytics: "Software",
  Labs: "Software",
  Robotics: "Manufacturing",
  Studio: "Creative services",
  Health: "Healthcare",
  Clinics: "Healthcare",
  Foods: "Food & beverage",
  Legal: "Professional services",
  Energy: "Energy",
  Retail: "Retail",
};
const COUNTRIES = ["Netherlands", "Germany", "Belgium", "France", "Denmark", "Austria"];
const FIRST = [
  "Elif",
  "Marcus",
  "Noor",
  "Sam",
  "Ilse",
  "Ravi",
  "Petra",
  "Owen",
  "Lena",
  "Jonas",
  "Aiko",
  "Tomás",
  "Freya",
  "Kofi",
  "Mei",
  "Anton",
];
const LAST = [
  "Arslan",
  "Weber",
  "Haddad",
  "Ortiz",
  "Moreau",
  "Castell",
  "Vos",
  "Hale",
  "Okafor",
  "Lindqvist",
  "Mensah",
  "Novak",
  "Duarte",
  "Brandt",
  "Ilic",
  "Sato",
];
const ROLES = [
  "Head of Operations",
  "CTO",
  "Finance Director",
  "COO",
  "IT Manager",
  "Procurement Lead",
];
const PRODUCTS = [
  "Platform licence",
  "Analytics add-on",
  "Onboarding package",
  "Support plan",
  "Seat expansion",
];

const iso = (date: Date) => date.toISOString().slice(0, 10);
const addDays = (isoDate: string, days: number) =>
  iso(new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * 86_400_000));

const SEGMENT_VALUE: Record<Segment, [number, number]> = {
  SMB: [3, 18],
  "Mid-market": [15, 60],
  Enterprise: [50, 240],
};

/** Build the sample dataset. Deterministic: same output every call. */
export function createSampleData(seed = 20261202): OrbitData {
  const rnd = seeded(seed);
  const accounts: Account[] = [];
  const deals: Deal[] = [];
  let closedCount = 0;

  PREFIX.forEach((prefix, i) => {
    const suffix = SUFFIX[i % SUFFIX.length]!;
    const id = `acc-${String(i + 1).padStart(2, "0")}`;
    const segment = SEGMENTS[i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : rnd.int(0, 2)]!;
    const first = rnd.pick(FIRST);
    const last = rnd.pick(LAST);
    const since = addDays(TODAY, -rnd.int(60, 900));
    accounts.push({
      id,
      name: `${prefix} ${suffix}`,
      industry: INDUSTRY[suffix] ?? "Services",
      segment,
      country: rnd.pick(COUNTRIES),
      owner: OWNERS[i % OWNERS.length]!,
      contact: {
        name: `${first} ${last}`,
        role: rnd.pick(ROLES),
        email: `${first
          .toLowerCase()
          .normalize("NFKD")
          .replace(/[^a-z]/g, "")}.${last.toLowerCase()}@example.com`,
      },
      since,
      notes: [
        {
          id: `${id}-n1`,
          date: addDays(TODAY, -rnd.int(3, 40)),
          author: OWNERS[i % OWNERS.length]!,
          text: rnd.pick([
            "Intro call went well; they want a pilot with one team first.",
            "Asked for references from customers in their industry.",
            "Budget is confirmed for next quarter.",
            "Security questionnaire sent back, no open issues.",
            "Champion is moving roles; need a second contact.",
          ]),
        },
      ],
    });

    const dealCount = rnd.int(1, 2);
    for (let d = 0; d < dealCount; d++) {
      const [lo, hi] = SEGMENT_VALUE[segment];
      const value = rnd.int(lo, hi) * 1000;
      const roll = rnd.next();
      const stage: StageId =
        roll < 0.14
          ? "lead"
          : roll < 0.3
            ? "qualified"
            : roll < 0.46
              ? "proposal"
              : roll < 0.58
                ? "negotiation"
                : roll < 0.86
                  ? "won"
                  : "lost";
      const created = addDays(TODAY, -rnd.int(20, 200));
      // Spread close dates across the last ~6 months so every month has activity.
      const closed =
        stage === "won" || stage === "lost"
          ? addDays(TODAY, -(2 + ((closedCount++ * 37) % 170)))
          : null;
      deals.push({
        id: `${id}-d${d + 1}`,
        accountId: id,
        title: rnd.pick(PRODUCTS),
        stage,
        value,
        createdAt: closed && closed < created ? addDays(closed, -30) : created,
        expectedClose: closed ?? addDays(TODAY, rnd.int(5, 120)),
        closedAt: closed,
      });
    }
  });
  return { accounts, deals };
}

export const stageOf = (id: StageId) => STAGES.find((s) => s.id === id)!;

export const formatEuro = (value: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);

export const formatCompactEuro = (value: number) =>
  value >= 1_000_000
    ? `€${(Math.round(value / 100_000) / 10).toString()}M`
    : value >= 10_000
      ? `€${Math.round(value / 1000)}K`
      : formatEuro(value);

export { addDays };
