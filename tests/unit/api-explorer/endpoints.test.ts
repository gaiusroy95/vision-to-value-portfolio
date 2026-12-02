import { describe, expect, it } from "vitest";

import {
  buildRequest,
  ENDPOINTS,
  formatRequest,
  getEndpoint,
  prettyBody,
  serverTiming,
} from "@/features/api-explorer/engine/endpoints";

describe("buildRequest", () => {
  it("adds only non-empty query parameters, encoded", () => {
    const list = getEndpoint("list-products")!;
    expect(buildRequest(list, { category: "lighting", limit: "3" }).url).toBe(
      "/api/lab/demo/products?category=lighting&limit=3",
    );
    expect(buildRequest(list, { category: "", limit: "" }).url).toBe("/api/lab/demo/products");
    expect(buildRequest(list, { category: "a b&c" }).url).toBe(
      "/api/lab/demo/products?category=a+b%26c",
    );
  });

  it("fills and encodes path parameters, and blocks when one is missing", () => {
    const get = getEndpoint("get-product")!;
    expect(buildRequest(get, { id: "p-104" })).toMatchObject({
      url: "/api/lab/demo/products/p-104",
      blocking: [],
    });
    expect(buildRequest(get, { id: "../x" }).url).toBe("/api/lab/demo/products/..%2Fx");
    expect(buildRequest(get, { id: " " }).blocking).toEqual(["id is required in the path."]);
  });

  it("sends JSON bodies with a content type and warns about invalid JSON", () => {
    const order = getEndpoint("create-order")!;
    const valid = buildRequest(order, {});
    expect(valid).toMatchObject({ method: "POST", warnings: [], blocking: [] });
    expect(valid.headers["content-type"]).toBe("application/json");
    expect(JSON.parse(valid.body!)).toMatchObject({ productId: "p-104" });

    const broken = buildRequest(order, {}, "{ nope");
    expect(broken.warnings).toHaveLength(1);
    expect(broken.blocking).toEqual([]); // still sendable: the server answers 400
    expect(buildRequest(order, {}, "x".repeat(9000)).blocking).toHaveLength(1);
  });

  it("formats the request as HTTP", () => {
    const text = formatRequest(buildRequest(getEndpoint("create-order")!, {}, '{"a":1}'));
    expect(text.split("\n")[0]).toBe("POST /api/lab/demo/orders HTTP/1.1");
    expect(text).toContain("content-type: application/json");
    expect(text.endsWith('{"a":1}')).toBe(true);
  });
});

describe("helpers", () => {
  it("reads Server-Timing durations", () => {
    expect(serverTiming('app;dur=1.25;desc="Handler"')).toBe(1.25);
    expect(serverTiming(null)).toBeNull();
    expect(serverTiming("app")).toBeNull();
  });

  it("pretty-prints JSON and leaves other text alone", () => {
    expect(prettyBody('{"a":1}')).toBe('{\n  "a": 1\n}');
    expect(prettyBody("plain")).toBe("plain");
  });

  it("gives every endpoint presets that build sendable requests", () => {
    for (const endpoint of ENDPOINTS) {
      expect(endpoint.presets.length).toBeGreaterThanOrEqual(3);
      for (const preset of endpoint.presets) {
        expect(
          buildRequest(endpoint, preset.values, preset.body ?? endpoint.body).blocking,
          preset.label,
        ).toEqual([]);
      }
    }
  });
});
