"use client";

import {
  type FormEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
} from "react";

import { cn } from "@/lib/utils/cn";

import {
  CATEGORIES,
  FINISH_FAMILIES,
  FINISHES,
  findVariant,
  formatEuro,
  getProduct,
  inStock,
  priceRange,
  type Product,
  variantPrice,
} from "./engine/catalog";
import {
  calculateTotals,
  cartCount,
  cartReducer,
  type CatalogFilter,
  type CheckoutErrors,
  type CheckoutForm,
  COUNTRIES,
  DEFAULT_FILTER,
  EMPTY_FORM,
  filterProducts,
  FREE_SHIPPING_FROM,
  maxQuantity,
  orderReference,
  resolveVariant,
  SAMPLE_FORM,
  SHIPPING,
  type SortKey,
  validateCheckout,
} from "./engine/shop";
import { ProductPlate } from "./ProductPlate";

type View =
  | { kind: "catalog" }
  | { kind: "product"; id: string }
  | { kind: "details" }
  | { kind: "review" }
  | { kind: "confirmed"; reference: string };

const PRICE_LIMITS = [
  { value: "", label: "Any price" },
  { value: "5000", label: "Up to €50" },
  { value: "10000", label: "Up to €100" },
  { value: "25000", label: "Up to €250" },
];

const SORTS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "name", label: "Name" },
];

const control =
  "min-h-11 w-full border border-border-control bg-surface-1 px-3 py-2 text-body-s text-fg placeholder:text-fg-subtle";
const primary =
  "inline-flex min-h-11 items-center justify-center bg-accent-value px-6 text-body-s font-medium text-on-value transition-feedback is-hover:bg-accent-value-hover is-active:bg-accent-value-pressed is-disabled:cursor-not-allowed is-disabled:opacity-40";
const secondary =
  "inline-flex min-h-11 items-center justify-center border border-fg px-5 text-body-s text-fg transition-feedback is-hover:bg-fg is-hover:text-bg is-disabled:opacity-40";
const link =
  "min-h-11 text-body-s text-accent-signal underline underline-offset-4 transition-feedback is-hover:text-accent-signal-hover";

/**
 * Maison — storefront demonstration. Catalog, filters, variants, cart and
 * pricing run on the pure engine in ./engine; checkout is simulated and never
 * asks for payment details.
 */
export function MaisonStore() {
  const [view, setView] = useState<View>({ kind: "catalog" });
  const [filter, setFilter] = useState<CatalogFilter>(DEFAULT_FILTER);
  const [cart, dispatch] = useReducer(cartReducer, []);
  const [promoInput, setPromoInput] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [form, setForm] = useState<CheckoutForm>(EMPTY_FORM);
  const [announcement, setAnnouncement] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const totals = calculateTotals(cart, { promoCode, delivery: form.delivery });
  const count = cartCount(cart);

  // Move focus to the new view's heading (not on first render).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [view]);

  const go = (next: View) => setView(next);
  const openCart = () => dialogRef.current?.showModal();
  const closeCart = () => dialogRef.current?.close();

  return (
    <div data-product="maison" className="border border-border font-sans">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-5 py-4 md:px-8">
        <button
          type="button"
          onClick={() => {
            setFilter(DEFAULT_FILTER);
            go({ kind: "catalog" });
          }}
          className="font-product text-heading-m tracking-wide text-fg uppercase"
        >
          Maison
        </button>
        <nav aria-label="Maison categories" className="order-3 w-full md:order-none md:w-auto">
          <ul role="list" className="flex flex-wrap gap-x-5 gap-y-1">
            {[{ id: "all" as const, label: "All" }, ...CATEGORIES].map((category) => {
              const current = view.kind === "catalog" && filter.category === category.id;
              return (
                <li key={category.id}>
                  <button
                    type="button"
                    aria-current={current ? "page" : undefined}
                    onClick={() => {
                      setFilter({ ...filter, category: category.id });
                      go({ kind: "catalog" });
                    }}
                    className={cn(
                      "min-h-11 min-w-11 text-body-s transition-feedback",
                      current
                        ? "text-fg underline decoration-accent-value decoration-2 underline-offset-8"
                        : "text-fg-muted is-hover:text-fg",
                    )}
                  >
                    {category.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <button
          type="button"
          onClick={openCart}
          aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
          className="min-h-11 border border-border-control px-4 text-body-s text-fg transition-feedback is-hover:border-fg"
        >
          Cart · {count}
        </button>
      </header>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="px-5 py-8 md:px-8 md:py-10">
        {view.kind === "catalog" && (
          <Catalog
            filter={filter}
            onFilter={setFilter}
            headingRef={headingRef}
            onOpen={(id) => go({ kind: "product", id })}
          />
        )}
        {view.kind === "product" && (
          <ProductView
            product={getProduct(view.id)!}
            headingRef={headingRef}
            onBack={() => go({ kind: "catalog" })}
            onAdd={(variantId, quantity, label) => {
              dispatch({ type: "add", variantId, quantity });
              setAnnouncement(`Added ${quantity} × ${label} to your cart.`);
            }}
            onViewCart={openCart}
            inCart={(variantId) => cart.find((l) => l.variantId === variantId)?.quantity ?? 0}
          />
        )}
        {view.kind === "details" && (
          <Details
            form={form}
            onChange={setForm}
            headingRef={headingRef}
            onBack={() => {
              go({ kind: "catalog" });
              openCart();
            }}
            onNext={() => go({ kind: "review" })}
            delivery={totals}
          />
        )}
        {view.kind === "review" && (
          <Review
            form={form}
            totals={totals}
            headingRef={headingRef}
            onEdit={() => go({ kind: "details" })}
            onPlace={() => {
              const reference = orderReference(cart, form);
              go({ kind: "confirmed", reference });
              setAnnouncement(
                `Order ${reference} confirmed. This was a simulation; nothing was charged.`,
              );
            }}
          />
        )}
        {view.kind === "confirmed" && (
          <Confirmed
            reference={view.reference}
            email={form.email}
            headingRef={headingRef}
            onContinue={() => {
              dispatch({ type: "clear" });
              setPromoCode("");
              setPromoInput("");
              setForm(EMPTY_FORM);
              setFilter(DEFAULT_FILTER);
              go({ kind: "catalog" });
            }}
          />
        )}
      </div>

      <CartDrawer
        dialogRef={dialogRef}
        totals={totals}
        cart={cart}
        onQuantity={(variantId, quantity) => dispatch({ type: "setQuantity", variantId, quantity })}
        onRemove={(variantId) => dispatch({ type: "remove", variantId })}
        promoInput={promoInput}
        onPromoInput={setPromoInput}
        onApplyPromo={() => setPromoCode(promoInput)}
        onClose={closeCart}
        onCheckout={() => {
          closeCart();
          go({ kind: "details" });
        }}
      />
    </div>
  );
}

/* ── Catalog ─────────────────────────────────────────────────────────── */

function Catalog({
  filter,
  onFilter,
  onOpen,
  headingRef,
}: {
  filter: CatalogFilter;
  onFilter: (filter: CatalogFilter) => void;
  onOpen: (id: string) => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const products = filterProducts(filter);
  const ids = { sort: useId(), price: useId() };
  const title =
    filter.category === "all"
      ? "All products"
      : (CATEGORIES.find((c) => c.id === filter.category)?.label ?? "Products");
  const filtersActive =
    filter.families.length > 0 || filter.inStockOnly || filter.maxPrice !== null;

  const filters = (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-2 text-label tracking-wide text-fg-subtle uppercase">Colour</legend>
        {FINISH_FAMILIES.map((family) => (
          <label
            key={family.id}
            className="flex min-h-11 cursor-pointer items-center gap-3 text-body-s text-fg"
          >
            <input
              type="checkbox"
              checked={filter.families.includes(family.id)}
              onChange={(e) =>
                onFilter({
                  ...filter,
                  families: e.target.checked
                    ? [...filter.families, family.id]
                    : filter.families.filter((f) => f !== family.id),
                })
              }
              className="size-4 accent-accent-value"
            />
            {family.label}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.price} className="text-label tracking-wide text-fg-subtle uppercase">
          Price
        </label>
        <select
          id={ids.price}
          value={filter.maxPrice === null ? "" : String(filter.maxPrice)}
          onChange={(e) =>
            onFilter({ ...filter, maxPrice: e.target.value ? Number(e.target.value) : null })
          }
          className={control}
        >
          {PRICE_LIMITS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-body-s text-fg">
        <input
          type="checkbox"
          checked={filter.inStockOnly}
          onChange={(e) => onFilter({ ...filter, inStockOnly: e.target.checked })}
          className="size-4 accent-accent-value"
        />
        In stock only
      </label>
      {filtersActive && (
        <button
          type="button"
          onClick={() =>
            onFilter({ ...DEFAULT_FILTER, category: filter.category, sort: filter.sort })
          }
          className={cn(link, "self-start")}
        >
          Clear filters
        </button>
      )}
    </div>
  );

  return (
    <section aria-labelledby="maison-catalog-title" className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="maison-catalog-title"
            ref={headingRef}
            tabIndex={-1}
            className="scroll-mt-28 font-product text-display-m text-fg"
          >
            {title}
          </h2>
          <p className="text-body-s text-fg-muted" aria-live="polite">
            {products.length} product{products.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor={ids.sort} className="text-body-s text-fg-muted">
            Sort
          </label>
          <select
            id={ids.sort}
            value={filter.sort}
            onChange={(e) => onFilter({ ...filter, sort: e.target.value as SortKey })}
            className={cn(control, "w-auto")}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-8 md:flex-row">
        <details className="border-y border-border py-2 md:hidden">
          <summary className="min-h-11 cursor-pointer content-center text-body-s text-fg">
            Filters{filtersActive ? " (active)" : ""}
          </summary>
          <div className="pt-4 pb-2">{filters}</div>
        </details>
        <aside aria-label="Filters" className="hidden w-48 shrink-0 md:block">
          {filters}
        </aside>

        {products.length === 0 ? (
          <div className="flex flex-1 flex-col items-start gap-3 py-10">
            <p className="font-product text-heading-l text-fg">Nothing matches these filters.</p>
            <button
              type="button"
              onClick={() => onFilter({ ...DEFAULT_FILTER, category: filter.category })}
              className={link}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul role="list" className="grid flex-1 grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onOpen={() => onOpen(product.id)} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function ProductCard({ product, onOpen }: { product: Product; onOpen: () => void }) {
  const { min, max } = priceRange(product);
  const available = inStock(product);
  const finishes = [...new Set(product.variants.map((v) => v.finish))];
  const first = FINISHES[product.variants[0]!.finish]!;
  return (
    <li className="flex flex-col gap-3">
      <button type="button" onClick={onOpen} className="group/card flex flex-col gap-3 text-left">
        <span className="relative block">
          <ProductPlate
            shape={product.shape}
            swatch={first.swatch}
            className="aspect-square w-full transition-state group-is-hover/card:opacity-90"
          />
          {!available && (
            <span className="absolute top-3 left-3 bg-bg px-2 py-1 text-label tracking-wide text-fg uppercase">
              Sold out
            </span>
          )}
        </span>
        <span className="flex flex-col gap-1">
          <span className="font-product text-body-l text-fg underline-offset-4 group-is-hover/card:underline">
            {product.name}
          </span>
          <span className="text-body-s text-fg-muted">
            {min === max ? formatEuro(min) : `From ${formatEuro(min)}`}
          </span>
        </span>
      </button>
      <span
        className="flex items-center gap-1.5"
        aria-label={`Finishes: ${finishes.map((f) => FINISHES[f]?.label).join(", ")}`}
        role="img"
      >
        {finishes.map((f) => (
          <span
            key={f}
            style={{ backgroundColor: FINISHES[f]?.swatch }}
            className="size-3 border border-border-control"
          />
        ))}
      </span>
    </li>
  );
}

/* ── Product detail ──────────────────────────────────────────────────── */

function ProductView({
  product,
  onBack,
  onAdd,
  onViewCart,
  inCart,
  headingRef,
}: {
  product: Product;
  onBack: () => void;
  onAdd: (variantId: string, quantity: number, label: string) => void;
  onViewCart: () => void;
  inCart: (variantId: string) => number;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const firstAvailable = product.variants.find((v) => v.stock > 0) ?? product.variants[0]!;
  const [finish, setFinish] = useState(firstAvailable.finish);
  const [size, setSize] = useState<string | null>(firstAvailable.size);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState<string | null>(null);
  const qtyId = useId();

  const variant = resolveVariant(product, finish, size);
  const finishes = [...new Set(product.variants.map((v) => v.finish))];
  const sizes = [
    ...new Set(product.variants.filter((v) => v.finish === finish).map((v) => v.size)),
  ].filter((s): s is string => s !== null);
  const allSizes = [...new Set(product.variants.map((v) => v.size))].filter(
    (s): s is string => s !== null,
  );
  const remaining = Math.max(0, maxQuantity(variant.id) - inCart(variant.id));
  const label = `${product.name}, ${FINISHES[variant.finish]?.label}${variant.size ? `, ${variant.size}` : ""}`;
  const category = CATEGORIES.find((c) => c.id === product.category)?.label;

  return (
    <article aria-labelledby="maison-product-title" className="flex flex-col gap-8">
      <button type="button" onClick={onBack} className={cn(link, "self-start")}>
        ← All products
      </button>
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        <ProductPlate
          shape={product.shape}
          swatch={FINISHES[variant.finish]?.swatch ?? "#ccc"}
          className="aspect-square w-full"
        />
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-label tracking-wide text-fg-subtle uppercase">{category}</p>
            <h2
              id="maison-product-title"
              ref={headingRef}
              tabIndex={-1}
              className="scroll-mt-28 font-product text-display-m text-fg"
            >
              {product.name}
            </h2>
            <p className="text-heading-m text-fg tabular-nums">
              {formatEuro(variantPrice(product, variant))}
              <span className="ml-2 text-body-s text-fg-subtle">incl. VAT</span>
            </p>
          </div>
          <p className="text-body text-fg-muted">{product.description}</p>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-body-s text-fg">
              Finish: <span className="text-fg-muted">{FINISHES[finish]?.label}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {finishes.map((f) => {
                const option = FINISHES[f]!;
                const available = product.variants.some((v) => v.finish === f && v.stock > 0);
                return (
                  <label
                    key={f}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center gap-2 border px-3 text-body-s transition-feedback has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
                      finish === f ? "border-fg text-fg" : "border-border-control text-fg-muted",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${product.id}-finish`}
                      value={f}
                      checked={finish === f}
                      onChange={() => {
                        setFinish(f);
                        setAdded(null);
                        const sizesForFinish = product.variants.filter((v) => v.finish === f);
                        if (!sizesForFinish.some((v) => v.size === size)) {
                          setSize(sizesForFinish[0]?.size ?? null);
                        }
                      }}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: option.swatch }}
                      className="size-4 border border-border-control"
                    />
                    {option.label}
                    {!available && <span className="text-fg-subtle">· sold out</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {allSizes.length > 0 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 text-body-s text-fg">Size</legend>
              <div className="flex flex-wrap gap-2">
                {allSizes.map((s) => {
                  const offered = sizes.includes(s);
                  const option = product.variants.find((v) => v.finish === finish && v.size === s);
                  return (
                    <label
                      key={s}
                      className={cn(
                        "flex min-h-11 min-w-14 items-center justify-center border px-3 text-body-s transition-feedback has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
                        !offered
                          ? "cursor-not-allowed border-border text-fg-subtle line-through"
                          : size === s
                            ? "cursor-pointer border-fg text-fg"
                            : "cursor-pointer border-border-control text-fg-muted",
                      )}
                    >
                      <input
                        type="radio"
                        name={`${product.id}-size`}
                        value={s}
                        checked={size === s}
                        disabled={!offered}
                        onChange={() => {
                          setSize(s);
                          setAdded(null);
                        }}
                        className="sr-only"
                      />
                      {s}
                      {option && option.priceDelta !== 0 && (
                        <span className="ml-1 text-fg-subtle">
                          {option.priceDelta > 0 ? "+" : "−"}
                          {formatEuro(Math.abs(option.priceDelta))}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          <p className="text-body-s">
            {variant.stock === 0 ? (
              <span className="text-status-danger">
                Sold out in this finish{variant.size ? " and size" : ""}.
              </span>
            ) : variant.stock <= 3 ? (
              <span className="text-status-warning">Only {variant.stock} left.</span>
            ) : (
              <span className="text-status-live">In stock.</span>
            )}
          </p>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-2">
              <label htmlFor={qtyId} className="text-body-s text-fg">
                Quantity
              </label>
              <select
                id={qtyId}
                value={Math.min(quantity, Math.max(1, remaining))}
                onChange={(e) => setQuantity(Number(e.target.value))}
                disabled={remaining === 0}
                className={cn(control, "w-24")}
              >
                {Array.from({ length: Math.max(1, remaining) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={remaining === 0}
              onClick={() => {
                const n = Math.min(quantity, remaining);
                onAdd(variant.id, n, label);
                setAdded(`${n} × ${label}`);
                setQuantity(1);
              }}
              className={primary}
            >
              {variant.stock === 0
                ? "Sold out"
                : remaining === 0
                  ? "All stock in your cart"
                  : "Add to cart"}
            </button>
          </div>
          {added && (
            <p className="flex flex-wrap items-center gap-x-4 text-body-s text-fg">
              Added {added}.
              <button type="button" onClick={onViewCart} className={link}>
                View cart
              </button>
            </p>
          )}

          <ul role="list" className="flex flex-col border-t border-border">
            {product.details.map((d) => (
              <li key={d} className="border-b border-border py-2 text-body-s text-fg-muted">
                {d}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

/* ── Cart drawer ─────────────────────────────────────────────────────── */

function CartDrawer({
  dialogRef,
  totals,
  cart,
  onQuantity,
  onRemove,
  promoInput,
  onPromoInput,
  onApplyPromo,
  onClose,
  onCheckout,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  totals: ReturnType<typeof calculateTotals>;
  cart: { variantId: string; quantity: number }[];
  onQuantity: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
  promoInput: string;
  onPromoInput: (value: string) => void;
  onApplyPromo: () => void;
  onClose: () => void;
  onCheckout: () => void;
}) {
  const promoId = useId();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="maison-cart-title"
      data-product="maison"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-media border-l border-border p-0 font-sans backdrop:bg-fg/40"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 id="maison-cart-title" className="font-product text-heading-l text-fg">
            Your cart
          </h2>
          <button type="button" onClick={onClose} className={link}>
            Close
          </button>
        </div>
        {totals.lines.length === 0 ? (
          <div className="flex flex-1 flex-col gap-2 px-5 py-8">
            <p className="font-product text-heading-m text-fg">Your cart is empty.</p>
            <p className="text-body-s text-fg-muted">
              Add something from the catalog to see prices calculated here.
            </p>
          </div>
        ) : (
          <>
            <ul role="list" className="flex-1 overflow-y-auto px-5">
              {cart.map((line) => {
                const found = findVariant(line.variantId);
                const priced = totals.lines.find((l) => l.variantId === line.variantId);
                if (!found || !priced) return null;
                const { product, variant } = found;
                const max = maxQuantity(variant.id);
                const variantLabel = `${FINISHES[variant.finish]?.label}${variant.size ? `, ${variant.size}` : ""}`;
                return (
                  <li key={line.variantId} className="flex gap-4 border-b border-border py-4">
                    <ProductPlate
                      shape={product.shape}
                      swatch={FINISHES[variant.finish]?.swatch ?? "#ccc"}
                      className="size-20 shrink-0"
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-product text-body text-fg">{product.name}</p>
                          <p className="text-body-s text-fg-muted">{variantLabel}</p>
                        </div>
                        <p className="text-body-s text-fg tabular-nums">
                          {formatEuro(priced.total)}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 text-body-s text-fg-muted">
                          Qty
                          <select
                            value={line.quantity}
                            onChange={(e) => onQuantity(line.variantId, Number(e.target.value))}
                            aria-label={`Quantity of ${product.name}, ${variantLabel}`}
                            className={cn(control, "w-20")}
                          >
                            {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          onClick={() => onRemove(line.variantId)}
                          aria-label={`Remove ${product.name}, ${variantLabel}`}
                          className={link}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-col gap-4 border-t border-border px-5 py-5">
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  onApplyPromo();
                }}
              >
                <label htmlFor={promoId} className="text-body-s text-fg">
                  Promotion code <span className="text-fg-subtle">(try WELCOME10)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id={promoId}
                    value={promoInput}
                    onChange={(e) => onPromoInput(e.target.value)}
                    autoComplete="off"
                    aria-describedby={totals.promo ? `${promoId}-result` : undefined}
                    className={control}
                  />
                  <button type="submit" className={secondary}>
                    Apply
                  </button>
                </div>
                {totals.promo && (
                  <p
                    id={`${promoId}-result`}
                    className={cn(
                      "text-body-s",
                      totals.promo.ok ? "text-status-live" : "text-status-danger",
                    )}
                  >
                    {totals.promo.ok ? `${totals.promo.label} applied.` : totals.promo.reason}
                  </p>
                )}
              </form>
              <TotalsList totals={totals} />
              <button type="button" onClick={onCheckout} className={primary}>
                Checkout
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function TotalsList({ totals }: { totals: ReturnType<typeof calculateTotals> }) {
  const rows: { term: string; value: ReactNode }[] = [
    { term: "Subtotal", value: formatEuro(totals.subtotal) },
    ...(totals.discount > 0
      ? [{ term: "Discount", value: `−${formatEuro(totals.discount)}` }]
      : []),
    { term: "Shipping", value: totals.shipping === 0 ? "Free" : formatEuro(totals.shipping) },
  ];
  return (
    <dl className="flex flex-col gap-1 text-body-s">
      {rows.map((row) => (
        <div key={row.term} className="flex justify-between gap-4">
          <dt className="text-fg-muted">{row.term}</dt>
          <dd className="text-fg tabular-nums">{row.value}</dd>
        </div>
      ))}
      <div className="mt-2 flex justify-between gap-4 border-t border-border pt-2">
        <dt className="font-medium text-fg">Total</dt>
        <dd className="font-medium text-fg tabular-nums">{formatEuro(totals.total)}</dd>
      </div>
      <div className="flex justify-between gap-4 text-fg-subtle">
        <dt>Includes VAT (21%)</dt>
        <dd className="tabular-nums">{formatEuro(totals.vat)}</dd>
      </div>
      {totals.toFreeShipping > 0 && (
        <p className="mt-2 text-fg-muted">
          Add {formatEuro(totals.toFreeShipping)} more for free standard shipping (from{" "}
          {formatEuro(FREE_SHIPPING_FROM)}).
        </p>
      )}
    </dl>
  );
}

/* ── Checkout (simulated) ────────────────────────────────────────────── */

function SimulationNote() {
  return (
    <p className="border-l-2 border-status-info pl-4 text-body-s text-fg-muted">
      <strong className="font-medium text-fg">Simulated checkout.</strong> There are no payment
      fields, nothing is charged, and nothing you type is stored or sent. Use made-up details.
    </p>
  );
}

function Steps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Details", "Review", "Confirmation"];
  return (
    <ol role="list" className="flex flex-wrap gap-x-6 gap-y-1 text-body-s">
      {steps.map((step, i) => (
        <li
          key={step}
          aria-current={i + 1 === current ? "step" : undefined}
          className={i + 1 === current ? "text-fg" : "text-fg-subtle"}
        >
          {i + 1}. {step}
        </li>
      ))}
    </ol>
  );
}

const FIELD_ORDER: (keyof CheckoutForm)[] = [
  "name",
  "email",
  "address",
  "postalCode",
  "city",
  "country",
];

function Details({
  form,
  onChange,
  onBack,
  onNext,
  delivery,
  headingRef,
}: {
  form: CheckoutForm;
  onChange: (form: CheckoutForm) => void;
  onBack: () => void;
  onNext: () => void;
  delivery: ReturnType<typeof calculateTotals>;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const base = useId();
  const set = (key: keyof CheckoutForm, value: string) => {
    const next = { ...form, [key]: value };
    onChange(next);
    if (submitted) setErrors(validateCheckout(next));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = validateCheckout(form);
    setErrors(found);
    setSubmitted(true);
    if (Object.keys(found).length > 0) {
      window.requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    onNext();
  };

  const field = (key: keyof CheckoutForm, label: string, input: ReactNode) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={`${base}-${key}`} className="text-body-s text-fg">
        {label}
      </label>
      {input}
      {errors[key] && (
        <p id={`${base}-${key}-error`} className="text-body-s text-status-danger">
          {errors[key]}
        </p>
      )}
    </div>
  );
  const attrs = (key: keyof CheckoutForm, autoComplete: string) => ({
    id: `${base}-${key}`,
    value: form[key],
    autoComplete,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${base}-${key}-error` : undefined,
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    className: cn(control, errors[key] && "border-status-danger"),
  });
  const errorList = FIELD_ORDER.filter((k) => errors[k]);

  if (delivery.lines.length === 0) {
    return (
      <section className="flex flex-col items-start gap-4">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-28 font-product text-display-m text-fg"
        >
          Checkout
        </h2>
        <p className="text-body text-fg-muted">Your cart is empty.</p>
        <button type="button" onClick={onBack} className={link}>
          ← Back to the shop
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="maison-details-title" className="flex max-w-narrow flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Steps current={1} />
        <h2
          id="maison-details-title"
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-28 font-product text-display-m text-fg"
        >
          Delivery details
        </h2>
        <SimulationNote />
      </div>

      {errorList.length > 0 && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="scroll-mt-28 border border-status-danger p-4"
        >
          <p className="text-body-s font-medium text-fg">
            Please check {errorList.length} field{errorList.length > 1 ? "s" : ""}:
          </p>
          <ul role="list" className="mt-2 flex flex-col gap-1">
            {errorList.map((key) => (
              <li key={key}>
                <a href={`#${base}-${key}`} className={link}>
                  {errors[key]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <button
          type="button"
          onClick={() => {
            onChange({ ...SAMPLE_FORM, delivery: form.delivery });
            setErrors({});
          }}
          className={cn(link, "self-start")}
        >
          Fill with sample details
        </button>
        {field("name", "Full name", <input {...attrs("name", "name")} />)}
        {field("email", "Email", <input type="email" {...attrs("email", "email")} />)}
        {field("address", "Street and number", <input {...attrs("address", "street-address")} />)}
        <div className="grid gap-5 sm:grid-cols-2">
          {field("postalCode", "Postal code", <input {...attrs("postalCode", "postal-code")} />)}
          {field("city", "City", <input {...attrs("city", "address-level2")} />)}
        </div>
        {field(
          "country",
          "Country",
          <select {...attrs("country", "country")}>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>,
        )}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-body-s text-fg">Delivery</legend>
          {(["standard", "express"] as const).map((method) => (
            <label
              key={method}
              className="flex min-h-11 cursor-pointer items-center gap-3 text-body-s text-fg"
            >
              <input
                type="radio"
                name="delivery"
                value={method}
                checked={form.delivery === method}
                onChange={() => set("delivery", method)}
                className="size-4 accent-accent-value"
              />
              {method === "standard" ? "Standard, 3–5 working days" : "Express, next working day"} ·{" "}
              {method === "standard" && delivery.subtotal - delivery.discount >= FREE_SHIPPING_FROM
                ? "free"
                : formatEuro(SHIPPING[method])}
            </label>
          ))}
        </fieldset>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className={primary}>
            Continue to review
          </button>
          <button type="button" onClick={onBack} className={link}>
            Back to cart
          </button>
        </div>
      </form>
    </section>
  );
}

function Review({
  form,
  totals,
  onEdit,
  onPlace,
  headingRef,
}: {
  form: CheckoutForm;
  totals: ReturnType<typeof calculateTotals>;
  onEdit: () => void;
  onPlace: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const country = COUNTRIES.find((c) => c.code === form.country)?.label;
  return (
    <section aria-labelledby="maison-review-title" className="flex max-w-narrow flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Steps current={2} />
        <h2
          id="maison-review-title"
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-28 font-product text-display-m text-fg"
        >
          Review your order
        </h2>
        <SimulationNote />
      </div>
      <div className="grid gap-8 sm:grid-cols-2">
        <div className="flex flex-col gap-2 text-body-s">
          <h3 className="text-label tracking-wide text-fg-subtle uppercase">Deliver to</h3>
          <p className="text-fg">
            {form.name}
            <br />
            {form.address}
            <br />
            {form.postalCode} {form.city}, {country}
          </p>
          <p className="text-fg-muted">{form.email}</p>
          <p className="text-fg-muted">
            {form.delivery === "standard" ? "Standard delivery" : "Express delivery"}
          </p>
          <button type="button" onClick={onEdit} className={cn(link, "self-start")}>
            Edit details
          </button>
        </div>
        <div className="flex flex-col gap-4">
          <h3 className="text-label tracking-wide text-fg-subtle uppercase">Items</h3>
          <ul role="list" className="flex flex-col gap-1 text-body-s">
            {totals.lines.map((line) => (
              <li key={line.variantId} className="flex justify-between gap-4">
                <span className="text-fg-muted">
                  {line.quantity} × {line.name}
                </span>
                <span className="text-fg tabular-nums">{formatEuro(line.total)}</span>
              </li>
            ))}
          </ul>
          <TotalsList totals={totals} />
        </div>
      </div>
      <div className="flex flex-col items-start gap-2">
        <button type="button" onClick={onPlace} className={primary}>
          Place order (simulated)
        </button>
        <p className="text-body-s text-fg-subtle">No payment is requested or taken.</p>
      </div>
    </section>
  );
}

function Confirmed({
  reference,
  email,
  onContinue,
  headingRef,
}: {
  reference: string;
  email: string;
  onContinue: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <section
      aria-labelledby="maison-confirmed-title"
      className="flex max-w-narrow flex-col items-start gap-6"
    >
      <Steps current={3} />
      <h2
        id="maison-confirmed-title"
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-28 font-product text-display-m text-fg"
      >
        Thank you. Order {reference} is confirmed.
      </h2>
      <p className="text-body text-fg-muted">
        In a real shop a confirmation would now be emailed to {email}. This is a simulation: no
        email was sent, no payment was taken and the order exists only in this page.
      </p>
      <button type="button" onClick={onContinue} className={primary}>
        Continue shopping
      </button>
    </section>
  );
}
