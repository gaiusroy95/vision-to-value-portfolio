import { DEMO_PRODUCTS } from "@/features/api-explorer/server/demo-data";
import { fail, rateLimit, respond } from "@/features/api-explorer/server/http";

/** GET /api/lab/demo/products/{id}: one synthetic product, 400 or 404 otherwise. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const started = performance.now();
  const limited = rateLimit(request, started);
  if (limited) return limited;

  const { id } = await params;
  if (!/^p-\d{3}$/.test(id)) {
    return fail(400, "invalid_id", "Product ids look like p-101.", started, {
      fields: { id: "Expected p- and three digits." },
    });
  }
  const product = DEMO_PRODUCTS.find((p) => p.id === id);
  if (!product) return fail(404, "not_found", `No product with id ${id}.`, started);
  return respond(200, { data: product }, started);
}
