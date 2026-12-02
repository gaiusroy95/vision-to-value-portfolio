/**
 * API Explorer: endpoint definitions and request building (ADR 0010).
 * Client-side and framework-free. Validation of record lives on the server;
 * the client only prepares what it will send and reports problems it can see
 * (unparseable JSON), with the option to send anyway and watch the server
 * respond.
 */

export type Method = "GET" | "POST";

export interface ParamSpec {
  name: string;
  in: "query" | "path";
  label: string;
  placeholder: string;
  help: string;
  /** Pre-filled example value. */
  example: string;
}

export interface EndpointSpec {
  id: string;
  method: Method;
  /** Path template, e.g. /api/lab/demo/products/{id} */
  path: string;
  title: string;
  description: string;
  params: ParamSpec[];
  /** Example JSON body for POST endpoints. */
  body?: string;
  /** Quick scenarios that set values to show a particular response. */
  presets: { label: string; values: Record<string, string>; body?: string }[];
}

const VALID_ORDER = JSON.stringify(
  { productId: "p-104", quantity: 2, email: "alex@example.com" },
  null,
  2,
);

export const ENDPOINTS: readonly EndpointSpec[] = [
  {
    id: "list-products",
    method: "GET",
    path: "/api/lab/demo/products",
    title: "List products",
    description: "Query parameters filter and limit the list. Unknown parameters are rejected.",
    params: [
      {
        name: "category",
        in: "query",
        label: "category",
        placeholder: "audio, lighting or desk",
        help: "Optional. One of audio, lighting, desk.",
        example: "lighting",
      },
      {
        name: "limit",
        in: "query",
        label: "limit",
        placeholder: "1–20",
        help: "Optional, 1–20, default 5.",
        example: "3",
      },
    ],
    presets: [
      { label: "200 · valid", values: { category: "lighting", limit: "3" } },
      { label: "400 · limit too high", values: { category: "", limit: "50" } },
      { label: "400 · unknown category", values: { category: "garden", limit: "" } },
    ],
  },
  {
    id: "get-product",
    method: "GET",
    path: "/api/lab/demo/products/{id}",
    title: "Get a product",
    description: "A path parameter selects one product.",
    params: [
      {
        name: "id",
        in: "path",
        label: "id",
        placeholder: "p-101",
        help: "Required. Looks like p-101.",
        example: "p-104",
      },
    ],
    presets: [
      { label: "200 · found", values: { id: "p-104" } },
      { label: "404 · not found", values: { id: "p-999" } },
      { label: "400 · malformed id", values: { id: "lamp" } },
    ],
  },
  {
    id: "create-order",
    method: "POST",
    path: "/api/lab/demo/orders",
    title: "Create an order",
    description:
      "A JSON body is validated field by field. Nothing is stored: the response says persisted: false.",
    params: [],
    body: VALID_ORDER,
    presets: [
      { label: "201 · created", values: {}, body: VALID_ORDER },
      {
        label: "400 · invalid fields",
        values: {},
        body: JSON.stringify({ productId: "lamp", quantity: 0, email: "not-an-email" }, null, 2),
      },
      {
        label: "409 · out of stock",
        values: {},
        body: JSON.stringify(
          { productId: "p-103", quantity: 1, email: "alex@example.com" },
          null,
          2,
        ),
      },
      { label: "400 · broken JSON", values: {}, body: '{ "productId": "p-104", ' },
    ],
  },
  {
    id: "slow",
    method: "GET",
    path: "/api/lab/demo/slow",
    title: "Slow response",
    description:
      "The server waits before answering. Set the client timeout below the delay to see a timeout.",
    params: [
      {
        name: "delay",
        in: "query",
        label: "delay",
        placeholder: "0–2000",
        help: "Milliseconds the server waits, 0–2000.",
        example: "800",
      },
    ],
    presets: [
      { label: "200 · 800 ms", values: { delay: "800" } },
      { label: "Timeout · 1,800 ms", values: { delay: "1800" } },
      { label: "400 · over the cap", values: { delay: "5000" } },
    ],
  },
];

export const getEndpoint = (id: string) => ENDPOINTS.find((e) => e.id === id);

export const DEFAULT_TIMEOUT_MS = 1500;
export const MAX_BODY_CHARS = 8 * 1024;

export interface BuiltRequest {
  method: Method;
  url: string;
  headers: Record<string, string>;
  body: string | null;
  /** Problems the client can see before sending. Sending is still allowed. */
  warnings: string[];
  /** Problems that make the request impossible to send. */
  blocking: string[];
}

/** Build the exact request from the form values. Pure. */
export function buildRequest(
  endpoint: EndpointSpec,
  values: Record<string, string>,
  body = endpoint.body ?? "",
): BuiltRequest {
  const warnings: string[] = [];
  const blocking: string[] = [];
  let path = endpoint.path;
  const query = new URLSearchParams();

  for (const param of endpoint.params) {
    const value = (values[param.name] ?? "").trim();
    if (param.in === "path") {
      if (!value) blocking.push(`${param.label} is required in the path.`);
      path = path.replace(`{${param.name}}`, encodeURIComponent(value || `{${param.name}}`));
    } else if (value) {
      query.set(param.name, value);
    }
  }

  const search = query.toString();
  const headers: Record<string, string> = { accept: "application/json" };
  let requestBody: string | null = null;

  if (endpoint.method === "POST") {
    headers["content-type"] = "application/json";
    requestBody = body;
    if (body.length > MAX_BODY_CHARS) blocking.push("The body is larger than 8 KB.");
    try {
      JSON.parse(body);
    } catch {
      warnings.push("The body is not valid JSON. Send it anyway to see how the server responds.");
    }
  }

  return {
    method: endpoint.method,
    url: search ? `${path}?${search}` : path,
    headers,
    body: requestBody,
    warnings,
    blocking,
  };
}

/** The request as a readable HTTP snippet. */
export function formatRequest(request: BuiltRequest): string {
  const lines = [`${request.method} ${request.url} HTTP/1.1`];
  for (const [key, value] of Object.entries(request.headers)) lines.push(`${key}: ${value}`);
  if (request.body !== null) lines.push("", request.body);
  return lines.join("\n");
}

/** Parse "app;dur=1.23;desc=..." into milliseconds. */
export function serverTiming(header: string | null): number | null {
  const match = header ? /dur=([\d.]+)/.exec(header) : null;
  return match ? Number(match[1]) : null;
}

export type Outcome =
  | {
      kind: "response";
      status: number;
      ok: boolean;
      durationMs: number;
      serverMs: number | null;
      sizeBytes: number;
      headers: Record<string, string>;
      body: string;
    }
  | { kind: "timeout"; durationMs: number; timeoutMs: number }
  | { kind: "network"; durationMs: number; message: string };

export const STATUS_TEXT: Record<number, string> = {
  200: "OK",
  201: "Created",
  400: "Bad Request",
  404: "Not Found",
  409: "Conflict",
  413: "Content Too Large",
  415: "Unsupported Media Type",
  429: "Too Many Requests",
  500: "Internal Server Error",
};

/** Pretty-print a JSON body; leave anything else untouched. */
export function prettyBody(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

/** Which headers to show: the ones that explain the response. */
export const SHOWN_HEADERS = [
  "content-type",
  "cache-control",
  "retry-after",
  "server-timing",
  "x-request-id",
];
