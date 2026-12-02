import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Integration tests for the Lab demo API (ADR 0010): the real route handlers,
 * real validation and rate limiting. Module state (the limiter) is reset per
 * test so limits don't leak between cases.
 */

let ip = 0;
const req = (path: string, init: RequestInit = {}) =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { "x-forwarded-for": `198.51.100.${ip}`, ...(init.headers ?? {}) },
  });

// Response bodies are inspected loosely in these tests.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const json = async (response: Response) => (await response.json()) as Record<string, any>;

beforeEach(() => {
  vi.resetModules();
  ip += 1;
});

describe("GET /api/lab/ping", () => {
  it("answers without caching", async () => {
    vi.doMock("next/server", () => ({ connection: async () => {} }));
    const { GET } = await import("@/app/api/lab/ping/route");
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true });
    vi.doUnmock("next/server");
  });
});

describe("GET /api/lab/demo/products", () => {
  it("lists products with defaults and filters by category", async () => {
    const { GET } = await import("@/app/api/lab/demo/products/route");
    const all = await GET(req("/api/lab/demo/products"));
    expect(all.status).toBe(200);
    expect(all.headers.get("cache-control")).toBe("no-store");
    expect(all.headers.get("server-timing")).toMatch(/^app;dur=\d+(\.\d+)?/);
    expect(all.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    const body = await json(all);
    expect(body.data).toHaveLength(5);
    expect(body.meta).toEqual({ total: 10, limit: 5 });

    const audio = await json(await GET(req("/api/lab/demo/products?category=audio&limit=20")));
    expect(audio.data.every((p: { category: string }) => p.category === "audio")).toBe(true);
    expect(audio.meta.total).toBe(3);
  });

  it("returns 400 with field messages for invalid or unknown parameters", async () => {
    const { GET } = await import("@/app/api/lab/demo/products/route");
    for (const query of [
      "limit=0",
      "limit=21",
      "limit=abc",
      "limit=2.5",
      "category=garden",
      "sort=price",
    ]) {
      const response = await GET(req(`/api/lab/demo/products?${query}`));
      expect(response.status, query).toBe(400);
      const body = await json(response);
      expect(body.error.code).toBe("invalid_query");
      expect(Object.keys(body.error.fields).length).toBeGreaterThan(0);
    }
  });
});

describe("GET /api/lab/demo/products/{id}", () => {
  const call = async (id: string) => {
    const { GET } = await import("@/app/api/lab/demo/products/[id]/route");
    return GET(req(`/api/lab/demo/products/${id}`), { params: Promise.resolve({ id }) });
  };

  it("returns the product, 404 for unknown ids and 400 for malformed ones", async () => {
    const found = await call("p-104");
    expect(found.status).toBe(200);
    expect((await json(found)).data).toMatchObject({ id: "p-104", name: "Clamp desk lamp" });
    expect((await call("p-999")).status).toBe(404);
    const bad = await call("lamp");
    expect(bad.status).toBe(400);
    expect((await json(bad)).error.code).toBe("invalid_id");
  });
});

describe("POST /api/lab/demo/orders", () => {
  const post = async (
    body: string,
    contentType = "application/json",
    extra: Record<string, string> = {},
  ) => {
    const { POST } = await import("@/app/api/lab/demo/orders/route");
    return POST(
      req("/api/lab/demo/orders", {
        method: "POST",
        body,
        headers: { "content-type": contentType, ...extra },
      }),
    );
  };
  const valid = { productId: "p-104", quantity: 2, email: "alex@example.com" };

  it("accepts a valid order, computes the total and stores nothing", async () => {
    const response = await post(JSON.stringify(valid));
    expect(response.status).toBe(201);
    const { data } = await json(response);
    expect(data).toMatchObject({
      productId: "p-104",
      quantity: 2,
      total: 13800,
      status: "accepted",
      persisted: false,
    });
    expect(data.orderId).toMatch(/^ord_[0-9a-f]{8}$/);
  });

  it("rejects wrong content types, oversized and malformed bodies", async () => {
    expect((await post(JSON.stringify(valid), "text/plain")).status).toBe(415);
    expect((await post(JSON.stringify({ ...valid, note: "x".repeat(9000) }))).status).toBe(413);
    expect(
      (await post(JSON.stringify(valid), "application/json", { "content-length": "999999" }))
        .status,
    ).toBe(413);
    const broken = await post("{not json");
    expect(broken.status).toBe(400);
    expect((await json(broken)).error.code).toBe("invalid_json");
  });

  it("returns field-level messages for invalid fields and unknown keys", async () => {
    const response = await post(
      JSON.stringify({ productId: "lamp", quantity: 0, email: "nope", extra: 1 }),
    );
    expect(response.status).toBe(400);
    const { error } = await json(response);
    expect(error.code).toBe("invalid_body");
    expect(Object.keys(error.fields)).toEqual(
      expect.arrayContaining(["productId", "quantity", "email"]),
    );
  });

  it("returns 404 for unknown products and 409 when stock is short", async () => {
    expect((await post(JSON.stringify({ ...valid, productId: "p-999" }))).status).toBe(404);
    const short = await post(JSON.stringify({ ...valid, productId: "p-103", quantity: 1 })); // stock 0
    expect(short.status).toBe(409);
    expect((await json(short)).error.code).toBe("insufficient_stock");
  });
});

describe("GET /api/lab/demo/slow", () => {
  it("waits for the requested delay, capped, and validates input", async () => {
    vi.useFakeTimers();
    const { GET } = await import("@/app/api/lab/demo/slow/route");
    const pending = GET(req("/api/lab/demo/slow?delay=1500"));
    await vi.advanceTimersByTimeAsync(1500);
    const response = await pending;
    vi.useRealTimers();
    expect(response.status).toBe(200);
    expect((await json(response)).data.requestedDelay).toBe(1500);
    for (const delay of ["2001", "-1", "abc", "1.5"]) {
      expect((await GET(req(`/api/lab/demo/slow?delay=${delay}`))).status, delay).toBe(400);
    }
  });
});

describe("rate limiting", () => {
  it("returns 429 with Retry-After after 120 requests a minute per client", async () => {
    const { GET } = await import("@/app/api/lab/demo/products/route");
    for (let i = 0; i < 120; i++) {
      expect((await GET(req("/api/lab/demo/products?limit=1"))).status).toBe(200);
    }
    const limited = await GET(req("/api/lab/demo/products?limit=1"));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await json(limited)).error.code).toBe("rate_limited");
    ip += 1; // another client is unaffected
    expect((await GET(req("/api/lab/demo/products?limit=1"))).status).toBe(200);
  });
});
