import { z } from "zod";

import { DEMO_CATEGORIES, DEMO_PRODUCTS } from "@/features/api-explorer/server/demo-data";
import { fail, fieldErrors, rateLimit, respond } from "@/features/api-explorer/server/http";

const query = z
  .object({
    category: z
      .enum(DEMO_CATEGORIES, { message: `Use one of: ${DEMO_CATEGORIES.join(", ")}.` })
      .optional(),
    limit: z.coerce
      .number({ message: "limit must be a number." })
      .int("limit must be a whole number.")
      .min(1, "limit must be at least 1.")
      .max(20, "limit can be at most 20.")
      .default(5),
  })
  .strict();

/** GET /api/lab/demo/products?category&limit: list synthetic products. */
export async function GET(request: Request) {
  const started = performance.now();
  const limited = rateLimit(request, started);
  if (limited) return limited;

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = query.safeParse(params);
  if (!parsed.success) {
    const unknown = parsed.error.issues.find((i) => i.code === "unrecognized_keys");
    return fail(
      400,
      "invalid_query",
      unknown
        ? "The request has a parameter this endpoint doesn't accept."
        : "Some query parameters are invalid.",
      started,
      { fields: fieldErrors(parsed.error.issues) },
    );
  }
  const { category, limit } = parsed.data;
  const matches = DEMO_PRODUCTS.filter((p) => !category || p.category === category);
  return respond(
    200,
    { data: matches.slice(0, limit), meta: { total: matches.length, limit } },
    started,
  );
}
