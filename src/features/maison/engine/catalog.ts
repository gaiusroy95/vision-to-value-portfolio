/**
 * Maison catalog — synthetic products for a fictional home-goods brand.
 * Prices are integer euro cents, VAT included. Finish colors are product
 * data (the object's own color), used only to draw its product plate.
 */

export type CategoryId = "living" | "kitchen" | "textiles" | "lighting";

export const CATEGORIES: readonly { id: CategoryId; label: string }[] = [
  { id: "living", label: "Living" },
  { id: "kitchen", label: "Kitchen & dining" },
  { id: "textiles", label: "Textiles" },
  { id: "lighting", label: "Lighting" },
];

/** Finish families, used by the color filter. */
export type FinishFamily = "neutral" | "earth" | "green" | "dark";

export interface Finish {
  id: string;
  label: string;
  family: FinishFamily;
  /** Product color for the plate drawing (data, not UI). */
  swatch: string;
}

export const FINISHES: Record<string, Finish> = {
  chalk: { id: "chalk", label: "Chalk", family: "neutral", swatch: "#e8e2d6" },
  sand: { id: "sand", label: "Sand", family: "neutral", swatch: "#d2bf9f" },
  clay: { id: "clay", label: "Clay", family: "earth", swatch: "#b0643f" },
  rust: { id: "rust", label: "Rust", family: "earth", swatch: "#8e4a2c" },
  moss: { id: "moss", label: "Moss", family: "green", swatch: "#6f7a4f" },
  sage: { id: "sage", label: "Sage", family: "green", swatch: "#a3ad8e" },
  ink: { id: "ink", label: "Ink", family: "dark", swatch: "#2f3338" },
  oak: { id: "oak", label: "Smoked oak", family: "dark", swatch: "#5b4636" },
};

export const FINISH_FAMILIES: readonly { id: FinishFamily; label: string }[] = [
  { id: "neutral", label: "Neutrals" },
  { id: "earth", label: "Earth tones" },
  { id: "green", label: "Greens" },
  { id: "dark", label: "Darks" },
];

export type Shape =
  "vase" | "bowl" | "lamp" | "pendant" | "chair" | "cushion" | "throw" | "mug" | "carafe";

export interface Variant {
  id: string;
  finish: string;
  size: string | null;
  /** Added to the base price, in cents (may be 0). */
  priceDelta: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  category: CategoryId;
  shape: Shape;
  /** Lowest price, in cents, VAT included. */
  basePrice: number;
  description: string;
  details: string[];
  /** Order in the "Featured" sort. */
  featured: number;
  variants: Variant[];
}

const v = (
  productId: string,
  finish: string,
  size: string | null,
  priceDelta: number,
  stock: number,
): Variant => ({
  id: `${productId}-${finish}${size ? `-${size.toLowerCase()}` : ""}`,
  finish,
  size,
  priceDelta,
  stock,
});

export const PRODUCTS: readonly Product[] = [
  {
    id: "ora-vase",
    name: "Ora vase",
    category: "living",
    shape: "vase",
    basePrice: 6800,
    description: "A hand-thrown stoneware vase with a soft shoulder and an unglazed foot.",
    details: ["Stoneware, reactive glaze", "Watertight", "Each piece varies slightly"],
    featured: 1,
    variants: [
      v("ora-vase", "chalk", "S", 0, 14),
      v("ora-vase", "chalk", "L", 3400, 6),
      v("ora-vase", "clay", "S", 0, 9),
      v("ora-vase", "clay", "L", 3400, 0),
      v("ora-vase", "ink", "S", 0, 4),
    ],
  },
  {
    id: "terra-bowl",
    name: "Terra serving bowl",
    category: "kitchen",
    shape: "bowl",
    basePrice: 4200,
    description: "A wide, shallow bowl for salads and shared plates.",
    details: ["Stoneware, food safe", "Dishwasher safe", "Ø 32 cm"],
    featured: 4,
    variants: [
      v("terra-bowl", "sand", null, 0, 20),
      v("terra-bowl", "rust", null, 0, 11),
      v("terra-bowl", "sage", null, 0, 7),
    ],
  },
  {
    id: "luma-lamp",
    name: "Luma table lamp",
    category: "lighting",
    shape: "lamp",
    basePrice: 18900,
    description: "A linen shade on a turned base. Warm, diffused light for reading corners.",
    details: ["Linen shade, solid wood base", "E27 bulb, not included", "Dimmable"],
    featured: 2,
    variants: [v("luma-lamp", "oak", null, 0, 5), v("luma-lamp", "chalk", null, 0, 3)],
  },
  {
    id: "halo-pendant",
    name: "Halo pendant",
    category: "lighting",
    shape: "pendant",
    basePrice: 24500,
    description: "A wide aluminium dome that throws light down onto the table.",
    details: ["Powder-coated aluminium", "Fabric cable, 200 cm", "Ø 45 cm or Ø 60 cm"],
    featured: 6,
    variants: [
      v("halo-pendant", "ink", "45", 0, 8),
      v("halo-pendant", "ink", "60", 6000, 2),
      v("halo-pendant", "moss", "45", 0, 0),
      v("halo-pendant", "moss", "60", 6000, 0),
    ],
  },
  {
    id: "sill-chair",
    name: "Sill lounge chair",
    category: "living",
    shape: "chair",
    basePrice: 64000,
    description: "A low lounge chair with a woven seat and a frame in solid oak.",
    details: ["Solid oak frame", "Hand-woven paper cord seat", "Ships assembled"],
    featured: 3,
    variants: [v("sill-chair", "oak", null, 0, 2), v("sill-chair", "sand", null, -4000, 4)],
  },
  {
    id: "dune-cushion",
    name: "Dune cushion",
    category: "textiles",
    shape: "cushion",
    basePrice: 5400,
    description: "A heavy washed-linen cushion with a feather insert.",
    details: ["100% washed linen", "Feather insert included", "Removable cover"],
    featured: 5,
    variants: [
      v("dune-cushion", "sand", "50", 0, 18),
      v("dune-cushion", "sand", "60", 1200, 9),
      v("dune-cushion", "sage", "50", 0, 12),
      v("dune-cushion", "rust", "50", 0, 3),
    ],
  },
  {
    id: "fold-throw",
    name: "Fold wool throw",
    category: "textiles",
    shape: "throw",
    basePrice: 12900,
    description: "A loosely woven lambswool throw with fringed ends.",
    details: ["Lambswool", "130 × 180 cm", "Dry clean"],
    featured: 7,
    variants: [
      v("fold-throw", "chalk", null, 0, 6),
      v("fold-throw", "moss", null, 0, 5),
      v("fold-throw", "rust", null, 0, 1),
    ],
  },
  {
    id: "still-mug",
    name: "Still mug, set of two",
    category: "kitchen",
    shape: "mug",
    basePrice: 3600,
    description: "Straight-sided mugs with a thumb-rest handle.",
    details: ["Stoneware", "300 ml", "Dishwasher and microwave safe"],
    featured: 8,
    variants: [
      v("still-mug", "chalk", null, 0, 30),
      v("still-mug", "ink", null, 0, 16),
      v("still-mug", "sage", null, 0, 10),
    ],
  },
  {
    id: "brook-carafe",
    name: "Brook carafe",
    category: "kitchen",
    shape: "carafe",
    basePrice: 4800,
    description: "A mouth-blown glass carafe with a tumbler that doubles as a lid.",
    details: ["Mouth-blown glass", "1 l", "Hand wash"],
    featured: 9,
    variants: [v("brook-carafe", "sage", null, 0, 0), v("brook-carafe", "chalk", null, 0, 0)],
  },
];

export const getProduct = (id: string) => PRODUCTS.find((p) => p.id === id);

export const variantPrice = (product: Product, variant: Variant) =>
  product.basePrice + variant.priceDelta;

export const inStock = (product: Product) => product.variants.some((x) => x.stock > 0);

export const priceRange = (product: Product) => {
  const prices = product.variants.map((x) => variantPrice(product, x));
  return { min: Math.min(...prices), max: Math.max(...prices) };
};

/** Find a product's variant by id, across the catalog. */
export function findVariant(variantId: string): { product: Product; variant: Variant } | null {
  for (const product of PRODUCTS) {
    const variant = product.variants.find((x) => x.id === variantId);
    if (variant) return { product, variant };
  }
  return null;
}

export const formatEuro = (cents: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(cents / 100);
