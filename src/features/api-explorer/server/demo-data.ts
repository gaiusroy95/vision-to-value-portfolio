import "server-only";

/** In-memory synthetic catalog for the demo API. Read-only; never persisted. */
export const DEMO_CATEGORIES = ["audio", "lighting", "desk"] as const;
export type DemoCategory = (typeof DEMO_CATEGORIES)[number];

export interface DemoProduct {
  id: string;
  name: string;
  category: DemoCategory;
  /** Euro cents. */
  price: number;
  stock: number;
}

export const DEMO_PRODUCTS: readonly DemoProduct[] = [
  { id: "p-101", name: "Studio headphones", category: "audio", price: 14900, stock: 12 },
  { id: "p-102", name: "Desk speaker pair", category: "audio", price: 22900, stock: 4 },
  { id: "p-103", name: "USB microphone", category: "audio", price: 8900, stock: 0 },
  { id: "p-104", name: "Clamp desk lamp", category: "lighting", price: 6900, stock: 21 },
  { id: "p-105", name: "Light bar", category: "lighting", price: 11900, stock: 7 },
  { id: "p-106", name: "Ambient strip", category: "lighting", price: 3900, stock: 33 },
  { id: "p-107", name: "Standing desk frame", category: "desk", price: 42900, stock: 3 },
  { id: "p-108", name: "Monitor arm", category: "desk", price: 9900, stock: 15 },
  { id: "p-109", name: "Cable tray", category: "desk", price: 2400, stock: 40 },
  { id: "p-110", name: "Desk mat", category: "desk", price: 2900, stock: 18 },
];
