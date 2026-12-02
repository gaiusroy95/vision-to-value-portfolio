import { describe, expect, it } from "vitest";

import { getProduct, PRODUCTS } from "@/features/maison/engine/catalog";
import {
  calculateTotals,
  cartReducer,
  type CartLine,
  checkPromo,
  DEFAULT_FILTER,
  EMPTY_FORM,
  filterProducts,
  orderReference,
  resolveVariant,
  SAMPLE_FORM,
  validateCheckout,
} from "@/features/maison/engine/shop";

const ids = (filter: Partial<typeof DEFAULT_FILTER>) =>
  filterProducts({ ...DEFAULT_FILTER, ...filter }).map((p) => p.id);

describe("catalog data", () => {
  it("has unique product and variant ids and non-negative stock", () => {
    const variantIds = PRODUCTS.flatMap((p) => p.variants.map((v) => v.id));
    expect(new Set(PRODUCTS.map((p) => p.id)).size).toBe(PRODUCTS.length);
    expect(new Set(variantIds).size).toBe(variantIds.length);
    for (const product of PRODUCTS) {
      for (const variant of product.variants) {
        expect(variant.stock).toBeGreaterThanOrEqual(0);
        expect(product.basePrice + variant.priceDelta).toBeGreaterThan(0);
      }
    }
  });
});

describe("filterProducts", () => {
  it("filters by category and keeps the featured order", () => {
    expect(ids({ category: "lighting" })).toEqual(["luma-lamp", "halo-pendant"]);
  });

  it("hides products with no stock in any variant", () => {
    expect(ids({})).toContain("brook-carafe");
    expect(ids({ inStockOnly: true })).not.toContain("brook-carafe");
  });

  it("matches any selected finish family", () => {
    const greens = ids({ families: ["green"] });
    expect(greens).toContain("terra-bowl"); // has a sage variant
    expect(greens).not.toContain("luma-lamp");
  });

  it("filters by the lowest price and sorts by price or name", () => {
    expect(ids({ maxPrice: 5000 })).toEqual(["terra-bowl", "still-mug", "brook-carafe"]);
    const ascending = filterProducts({ ...DEFAULT_FILTER, sort: "price-asc" });
    const prices = ascending.map((p) =>
      Math.min(...p.variants.map((v) => p.basePrice + v.priceDelta)),
    );
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(ids({ sort: "name" })[0]).toBe("brook-carafe");
  });

  it("returns nothing, not an error, when filters exclude everything", () => {
    expect(ids({ category: "lighting", maxPrice: 1000 })).toEqual([]);
  });
});

describe("variants", () => {
  it("resolves finish and size, with price adjustments", () => {
    const vase = getProduct("ora-vase")!;
    expect(resolveVariant(vase, "chalk", "L")).toMatchObject({
      id: "ora-vase-chalk-l",
      priceDelta: 3400,
    });
    // Ink comes in S only: asking for L falls back to the ink variant that exists.
    expect(resolveVariant(vase, "ink", "L").id).toBe("ora-vase-ink-s");
  });
});

describe("cart", () => {
  it("adds, merges and caps quantities at stock", () => {
    let cart: CartLine[] = [];
    cart = cartReducer(cart, { type: "add", variantId: "sill-chair-oak" });
    cart = cartReducer(cart, { type: "add", variantId: "sill-chair-oak", quantity: 5 });
    expect(cart).toEqual([{ variantId: "sill-chair-oak", quantity: 2 }]); // stock 2
  });

  it("refuses out-of-stock variants and caps a line at 10", () => {
    expect(cartReducer([], { type: "add", variantId: "ora-vase-clay-l" })).toEqual([]);
    const cart = cartReducer([], { type: "add", variantId: "still-mug-chalk", quantity: 50 });
    expect(cart[0]?.quantity).toBe(10);
  });

  it("updates and removes lines; zero or invalid quantities remove", () => {
    let cart = cartReducer([], { type: "add", variantId: "terra-bowl-sand", quantity: 3 });
    cart = cartReducer(cart, { type: "setQuantity", variantId: "terra-bowl-sand", quantity: 1 });
    expect(cart[0]?.quantity).toBe(1);
    expect(
      cartReducer(cart, { type: "setQuantity", variantId: "terra-bowl-sand", quantity: 0 }),
    ).toEqual([]);
    expect(
      cartReducer(cart, {
        type: "setQuantity",
        variantId: "terra-bowl-sand",
        quantity: Number.NaN,
      }),
    ).toEqual([]);
    expect(cartReducer(cart, { type: "remove", variantId: "terra-bowl-sand" })).toEqual([]);
    expect(cartReducer(cart, { type: "clear" })).toEqual([]);
  });
});

describe("calculateTotals", () => {
  it("sums lines and charges standard shipping under the threshold", () => {
    const totals = calculateTotals([{ variantId: "terra-bowl-sand", quantity: 2 }]);
    expect(totals).toMatchObject({ subtotal: 8400, discount: 0, shipping: 950, total: 9350 });
    expect(totals.toFreeShipping).toBe(6600);
    // VAT contained in a VAT-inclusive total of €93.50 at 21%.
    expect(totals.vat).toBe(1623);
  });

  it("gives free standard shipping from €150 but always charges express", () => {
    const cart = [{ variantId: "luma-lamp-oak", quantity: 1 }];
    expect(calculateTotals(cart).shipping).toBe(0);
    expect(calculateTotals(cart, { delivery: "express" }).shipping).toBe(1900);
  });

  it("applies WELCOME10 to merchandise only, from €100, case-insensitively", () => {
    const cart = [{ variantId: "luma-lamp-oak", quantity: 1 }]; // €189
    const totals = calculateTotals(cart, { promoCode: " welcome10 " });
    expect(totals).toMatchObject({ discount: 1890, shipping: 0, total: 17010 });
    expect(checkPromo("WELCOME10", 9_999)).toMatchObject({ ok: false });
    expect(checkPromo("FREE", 50_000)).toEqual({ ok: false, reason: "This code isn't valid." });
    expect(checkPromo("", 50_000)).toBeNull();
  });

  it("decides free shipping after the discount", () => {
    // €160 of cushions → €144 after 10%: below €150, so standard shipping applies.
    const cart = [
      { variantId: "dune-cushion-sand-50", quantity: 1 },
      { variantId: "dune-cushion-sand-60", quantity: 1 },
      { variantId: "terra-bowl-sand", quantity: 1 },
    ];
    const totals = calculateTotals(cart, { promoCode: "WELCOME10" });
    expect(totals.subtotal).toBe(16_200);
    expect(totals.discount).toBe(1620);
    expect(totals.shipping).toBe(950);
  });

  it("is zero for an empty cart and ignores unknown variants", () => {
    expect(calculateTotals([{ variantId: "ghost", quantity: 2 }])).toMatchObject({
      subtotal: 0,
      shipping: 0,
      total: 0,
      lines: [],
    });
  });
});

describe("checkout validation", () => {
  it("accepts the sample details and rejects empty ones field by field", () => {
    expect(validateCheckout(SAMPLE_FORM)).toEqual({});
    expect(Object.keys(validateCheckout(EMPTY_FORM)).sort()).toEqual(
      ["address", "city", "email", "name", "postalCode"].sort(),
    );
  });

  it("checks postal codes per country", () => {
    expect(
      validateCheckout({ ...SAMPLE_FORM, country: "DE", postalCode: "1012 AB" }).postalCode,
    ).toMatch(/10115/);
    expect(validateCheckout({ ...SAMPLE_FORM, country: "DE", postalCode: "10115" })).toEqual({});
    expect(validateCheckout({ ...SAMPLE_FORM, country: "XX" }).country).toBeDefined();
  });

  it("makes deterministic simulated order references", () => {
    const cart = [{ variantId: "terra-bowl-sand", quantity: 1 }];
    expect(orderReference(cart, SAMPLE_FORM)).toBe(orderReference(cart, SAMPLE_FORM));
    expect(orderReference(cart, SAMPLE_FORM)).toMatch(/^MSN-[0-9A-Z]{7}$/);
  });
});
