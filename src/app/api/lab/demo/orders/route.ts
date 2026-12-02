import { z } from "zod";

import { DEMO_PRODUCTS } from "@/features/api-explorer/server/demo-data";
import {
  fail,
  fieldErrors,
  MAX_BODY_BYTES,
  rateLimit,
  respond,
} from "@/features/api-explorer/server/http";

const order = z
  .object({
    productId: z
      .string({ message: "productId is required." })
      .regex(/^p-\d{3}$/, "productId looks like p-101."),
    quantity: z
      .number({ message: "quantity must be a number." })
      .int("quantity must be a whole number.")
      .min(1, "quantity must be at least 1.")
      .max(10, "quantity can be at most 10."),
    email: z.email({ message: "email must be a valid address." }).max(120),
  })
  .strict();

/**
 * POST /api/lab/demo/orders: validates a synthetic order and echoes it.
 * Nothing is stored, charged or sent: the response says so (persisted: false).
 */
export async function POST(request: Request) {
  const started = performance.now();
  const limited = rateLimit(request, started);
  if (limited) return limited;

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return fail(
      415,
      "unsupported_media_type",
      "Send the order as JSON with Content-Type: application/json.",
      started,
    );
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) {
    return fail(
      413,
      "payload_too_large",
      `Bodies are limited to ${MAX_BODY_BYTES / 1024} KB.`,
      started,
    );
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return fail(
      413,
      "payload_too_large",
      `Bodies are limited to ${MAX_BODY_BYTES / 1024} KB.`,
      started,
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail(400, "invalid_json", "The body is not valid JSON.", started);
  }
  const parsed = order.safeParse(json);
  if (!parsed.success) {
    return fail(400, "invalid_body", "Some fields are invalid.", started, {
      fields: fieldErrors(parsed.error.issues),
    });
  }
  const { productId, quantity } = parsed.data;
  const product = DEMO_PRODUCTS.find((p) => p.id === productId);
  if (!product) return fail(404, "not_found", `No product with id ${productId}.`, started);
  if (quantity > product.stock) {
    return fail(
      409,
      "insufficient_stock",
      `Only ${product.stock} of ${product.name} in stock.`,
      started,
    );
  }
  return respond(
    201,
    {
      data: {
        orderId: `ord_${crypto.randomUUID().slice(0, 8)}`,
        productId,
        quantity,
        total: product.price * quantity,
        currency: "EUR",
        status: "accepted",
        persisted: false,
      },
    },
    started,
  );
}
