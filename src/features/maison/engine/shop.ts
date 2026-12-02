import {
  type CategoryId,
  FINISHES,
  type FinishFamily,
  findVariant,
  inStock,
  priceRange,
  type Product,
  PRODUCTS,
  variantPrice,
} from "./catalog";

/* ── Filtering and sorting ───────────────────────────────────────────── */

export type SortKey = "featured" | "price-asc" | "price-desc" | "name";

export interface CatalogFilter {
  category: CategoryId | "all";
  families: FinishFamily[];
  inStockOnly: boolean;
  /** Maximum lowest price, in cents, or null for any. */
  maxPrice: number | null;
  sort: SortKey;
}

export const DEFAULT_FILTER: CatalogFilter = {
  category: "all",
  families: [],
  inStockOnly: false,
  maxPrice: null,
  sort: "featured",
};

export function filterProducts(
  filter: CatalogFilter,
  products: readonly Product[] = PRODUCTS,
): Product[] {
  const matches = products.filter((product) => {
    if (filter.category !== "all" && product.category !== filter.category) return false;
    if (filter.inStockOnly && !inStock(product)) return false;
    if (filter.maxPrice !== null && priceRange(product).min > filter.maxPrice) return false;
    if (filter.families.length > 0) {
      const families = new Set(product.variants.map((v) => FINISHES[v.finish]?.family));
      if (!filter.families.some((f) => families.has(f))) return false;
    }
    return true;
  });
  const compare: Record<SortKey, (a: Product, b: Product) => number> = {
    featured: (a, b) => a.featured - b.featured,
    "price-asc": (a, b) => priceRange(a).min - priceRange(b).min || a.featured - b.featured,
    "price-desc": (a, b) => priceRange(b).min - priceRange(a).min || a.featured - b.featured,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return matches.sort(compare[filter.sort]);
}

/** Variant selection: pick finish, then size; fall back to the first available. */
export function resolveVariant(product: Product, finish: string, size: string | null) {
  return (
    product.variants.find((v) => v.finish === finish && v.size === size) ??
    product.variants.find((v) => v.finish === finish) ??
    product.variants[0]!
  );
}

/* ── Cart ────────────────────────────────────────────────────────────── */

export interface CartLine {
  variantId: string;
  quantity: number;
}

export type CartAction =
  | { type: "add"; variantId: string; quantity?: number }
  | { type: "setQuantity"; variantId: string; quantity: number }
  | { type: "remove"; variantId: string }
  | { type: "clear" };

export const MAX_PER_LINE = 10;

/** Quantity a line may hold: stock and a per-line limit. */
export function maxQuantity(variantId: string): number {
  const found = findVariant(variantId);
  return found ? Math.min(found.variant.stock, MAX_PER_LINE) : 0;
}

export function cartReducer(cart: readonly CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "add": {
      const limit = maxQuantity(action.variantId);
      if (limit === 0) return [...cart];
      const existing = cart.find((l) => l.variantId === action.variantId);
      const quantity = Math.min(limit, (existing?.quantity ?? 0) + (action.quantity ?? 1));
      return existing
        ? cart.map((l) => (l.variantId === action.variantId ? { ...l, quantity } : l))
        : [...cart, { variantId: action.variantId, quantity }];
    }
    case "setQuantity": {
      const quantity = Math.min(maxQuantity(action.variantId), Math.floor(action.quantity));
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return cart.filter((l) => l.variantId !== action.variantId);
      }
      return cart.map((l) => (l.variantId === action.variantId ? { ...l, quantity } : l));
    }
    case "remove":
      return cart.filter((l) => l.variantId !== action.variantId);
    case "clear":
      return [];
  }
}

export const cartCount = (cart: readonly CartLine[]) =>
  cart.reduce((n, line) => n + line.quantity, 0);

/* ── Pricing ─────────────────────────────────────────────────────────── */

export const VAT_RATE = 0.21;
export const FREE_SHIPPING_FROM = 15_000;
export const SHIPPING = { standard: 950, express: 1900 } as const;
export type DeliveryMethod = keyof typeof SHIPPING;

/** One synthetic promotion: 10% off merchandise from €100. */
export const PROMOTIONS: Record<string, { label: string; percent: number; minimum: number }> = {
  WELCOME10: { label: "Welcome, 10% off", percent: 10, minimum: 10_000 },
};

export type PromoResult =
  { ok: true; code: string; label: string } | { ok: false; reason: string } | null;

export function checkPromo(code: string, subtotal: number): PromoResult {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  const promo = PROMOTIONS[normalized];
  if (!promo) return { ok: false, reason: "This code isn't valid." };
  if (subtotal < promo.minimum) {
    return { ok: false, reason: `This code needs a subtotal of at least €${promo.minimum / 100}.` };
  }
  return { ok: true, code: normalized, label: promo.label };
}

export interface Totals {
  lines: { variantId: string; name: string; unitPrice: number; quantity: number; total: number }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  /** VAT contained in the total (prices include VAT). */
  vat: number;
  promo: PromoResult;
  /** Cents still needed for free standard shipping, or 0. */
  toFreeShipping: number;
}

/**
 * Price calculation. All amounts are integer cents, prices include VAT.
 * Discount applies to merchandise only; free standard shipping is decided on
 * the discounted merchandise amount; express is never free.
 */
export function calculateTotals(
  cart: readonly CartLine[],
  options: { promoCode?: string; delivery?: DeliveryMethod } = {},
): Totals {
  const lines = cart.flatMap((line) => {
    const found = findVariant(line.variantId);
    if (!found) return [];
    const unitPrice = variantPrice(found.product, found.variant);
    return [
      {
        variantId: line.variantId,
        name: found.product.name,
        unitPrice,
        quantity: line.quantity,
        total: unitPrice * line.quantity,
      },
    ];
  });
  const subtotal = lines.reduce((sum, l) => sum + l.total, 0);
  const promo = checkPromo(options.promoCode ?? "", subtotal);
  const discount =
    promo?.ok === true ? Math.round((subtotal * PROMOTIONS[promo.code]!.percent) / 100) : 0;
  const merchandise = subtotal - discount;
  const delivery = options.delivery ?? "standard";
  const shipping =
    lines.length === 0
      ? 0
      : delivery === "standard" && merchandise >= FREE_SHIPPING_FROM
        ? 0
        : SHIPPING[delivery];
  const total = merchandise + shipping;
  const vat = Math.round(total - total / (1 + VAT_RATE));
  return {
    lines,
    subtotal,
    discount,
    shipping,
    total,
    vat,
    promo,
    toFreeShipping: lines.length > 0 ? Math.max(0, FREE_SHIPPING_FROM - merchandise) : 0,
  };
}

/* ── Checkout (simulated: no payment details are ever collected) ─────── */

export interface CheckoutForm {
  name: string;
  email: string;
  address: string;
  postalCode: string;
  city: string;
  country: string;
  delivery: DeliveryMethod;
}

export const COUNTRIES = [
  { code: "NL", label: "Netherlands", postal: /^\d{4}\s?[A-Z]{2}$/i, example: "1012 AB" },
  { code: "DE", label: "Germany", postal: /^\d{5}$/, example: "10115" },
  { code: "FR", label: "France", postal: /^\d{5}$/, example: "75002" },
  { code: "BE", label: "Belgium", postal: /^\d{4}$/, example: "1000" },
] as const;

export const EMPTY_FORM: CheckoutForm = {
  name: "",
  email: "",
  address: "",
  postalCode: "",
  city: "",
  country: "NL",
  delivery: "standard",
};

/** Clearly fictional sample details for the demo's "fill" button. */
export const SAMPLE_FORM: CheckoutForm = {
  name: "Alex Example",
  email: "alex@example.com",
  address: "Voorbeeldstraat 12",
  postalCode: "1012 AB",
  city: "Amsterdam",
  country: "NL",
  delivery: "standard",
};

export type CheckoutErrors = Partial<Record<keyof CheckoutForm, string>>;

export function validateCheckout(form: CheckoutForm): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const country = COUNTRIES.find((c) => c.code === form.country);
  if (form.name.trim().length < 2) errors.name = "Enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
    errors.email = "Enter an email address like name@example.com.";
  }
  if (form.address.trim().length < 5) errors.address = "Enter a street and house number.";
  if (form.city.trim().length < 2) errors.city = "Enter a city.";
  if (!country) errors.country = "Choose a country we deliver to.";
  else if (!country.postal.test(form.postalCode.trim())) {
    errors.postalCode = `Enter a postal code like ${country.example}.`;
  }
  if (form.delivery !== "standard" && form.delivery !== "express") {
    errors.delivery = "Choose a delivery method.";
  }
  return errors;
}

/** Deterministic, clearly simulated order reference. */
export function orderReference(cart: readonly CartLine[], form: CheckoutForm): string {
  const input = `${form.email.toLowerCase()}|${cart.map((l) => `${l.variantId}x${l.quantity}`).join(",")}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `MSN-${(h >>> 0).toString(36).toUpperCase().padStart(7, "0").slice(-7)}`;
}
