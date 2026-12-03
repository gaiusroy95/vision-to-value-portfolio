import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * POST /api/contact: the real route handler, validation and spam checks,
 * with the email provider (fetch) mocked. Success may only be reported when
 * the provider accepted the message.
 */

const KEY = "re_test_secret_never_leak";
const INBOX = "owner-inbox@portfolio.test";
let ip = 0;
let providerCalls: { url: string; init: RequestInit }[] = [];
let providerResponse: () => Promise<Response> = async () => Response.json({ id: "email_123" });

async function loadRoute(env: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubEnv("RESEND_API_KEY", KEY);
  vi.stubEnv("CONTACT_EMAIL", INBOX);
  vi.stubEnv("CONTACT_FROM_EMAIL", "Portfolio <hello@portfolio.test>");
  vi.stubEnv("CONTACT_RATE_LIMIT", "3");
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import("@/app/api/contact/route");
}

const valid = () => ({
  name: "Alex Example",
  email: "alex@company.io",
  company: "Company",
  type: "full-time",
  message: "We're hiring a senior engineer for our remote product team.",
  timeline: "month",
  website: "",
  startedAt: Date.now() - 20_000,
});

function request(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost:3000/api/contact", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: {
      "content-type": "application/json",
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "x-forwarded-for": `203.0.113.${ip}`,
      ...headers,
    },
  });
}

async function readJson(response: Response) {
  const text = await response.text();
  expect(text).not.toContain(KEY);
  expect(text).not.toContain(INBOX);
  return JSON.parse(text) as { ok: boolean; code?: string; fields?: Record<string, string> };
}

beforeEach(() => {
  ip += 1;
  providerCalls = [];
  providerResponse = async () => Response.json({ id: "email_123" });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    providerCalls.push({ url, init });
    return providerResponse();
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("delivery configuration", () => {
  it("refuses to accept messages when delivery isn't fully configured", async () => {
    for (const missing of ["RESEND_API_KEY", "CONTACT_EMAIL", "CONTACT_FROM_EMAIL"]) {
      const { POST } = await loadRoute({ [missing]: "" });
      const response = await POST(request(valid()));
      expect(response.status, missing).toBe(503);
      expect((await readJson(response)).code).toBe("delivery_unavailable");
    }
    expect(providerCalls).toHaveLength(0);
  });
});

describe("successful delivery", () => {
  it("sends one email with the visitor as reply-to and reports success only then", async () => {
    const { POST } = await loadRoute();
    const response = await POST(request(valid()));
    expect(response.status).toBe(200);
    expect(await readJson(response)).toEqual({ ok: true });

    expect(providerCalls).toHaveLength(1);
    const { url, init } = providerCalls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    const headers = init.headers as Record<string, string>;
    expect(headers.authorization).toBe(`Bearer ${KEY}`);
    expect(headers["idempotency-key"]).toMatch(/^contact-[0-9a-f]{32}$/);
    const payload = JSON.parse(init.body as string);
    expect(payload).toMatchObject({
      from: "Portfolio <hello@portfolio.test>",
      to: [INBOX],
      reply_to: "alex@company.io",
      subject: "Portfolio enquiry: Full-time remote opportunities from Alex Example",
    });
    expect(payload.text).toContain("Timeline: Within a month");
  });
});

describe("never a fake success", () => {
  it.each([
    ["the provider rejects the message", async () => new Response("{}", { status: 422 })],
    ["the provider errors", async () => new Response("oops", { status: 500 })],
    [
      "the network fails",
      async () => {
        throw new TypeError("fetch failed");
      },
    ],
  ])("reports failure when %s", async (_, behaviour) => {
    providerResponse = behaviour as () => Promise<Response>;
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { POST } = await loadRoute();
    const response = await POST(request(valid()));
    expect(response.status).toBe(502);
    const body = await readJson(response);
    expect(body).toMatchObject({ ok: false, code: "delivery_failed" });
    spy.mockRestore();
  });
});

describe("spam protection and validation", () => {
  it("rejects the honeypot, too-fast and stale submissions without sending", async () => {
    const { POST } = await loadRoute();
    for (const patch of [
      { website: "https://spam.example" },
      { startedAt: Date.now() - 500 },
      { startedAt: Date.now() - 2 * 24 * 60 * 60 * 1000 },
      { startedAt: "soon" },
    ]) {
      const response = await POST(request({ ...valid(), ...patch }));
      expect(response.status, JSON.stringify(patch)).toBe(400);
      expect((await readJson(response)).code).toBe("rejected");
    }
    expect(providerCalls).toHaveLength(0);
  });

  it("returns field errors for invalid input", async () => {
    const { POST } = await loadRoute();
    const response = await POST(request({ ...valid(), email: "nope", message: "short" }));
    expect(response.status).toBe(400);
    const body = await readJson(response);
    expect(body.code).toBe("validation_failed");
    expect(Object.keys(body.fields ?? {}).sort()).toEqual(["email", "message"]);
    expect(providerCalls).toHaveLength(0);
  });

  it("rejects cross-origin, oversized and malformed requests", async () => {
    const { POST } = await loadRoute();
    expect((await POST(request(valid(), { origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(request({ ...valid(), message: "x".repeat(20_000) }))).status).toBe(413);
    expect((await POST(request(valid(), { "content-length": "999999" }))).status).toBe(413);
    expect((await POST(request("{not json"))).status).toBe(400);
    expect((await POST(request("[1,2]"))).status).toBe(400);
    expect(providerCalls).toHaveLength(0);
  });

  it("rate-limits per visitor and caps the day", async () => {
    const { POST } = await loadRoute({ CONTACT_RATE_LIMIT: "2", CONTACT_DAILY_LIMIT: "3" });
    const send = (from: string) => POST(request(valid(), { "x-forwarded-for": from }));
    expect((await send("198.51.100.1")).status).toBe(200);
    expect((await send("198.51.100.1")).status).toBe(200);
    const limited = await send("198.51.100.1");
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await send("198.51.100.2")).status).toBe(200);
    const capped = await send("198.51.100.3");
    expect(capped.status).toBe(503);
    expect((await readJson(capped)).code).toBe("daily_limit");
    expect(providerCalls).toHaveLength(3);
  });
});
