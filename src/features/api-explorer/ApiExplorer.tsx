"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { StatusIndicator, type StatusTone } from "@/components/ui/StatusIndicator";
import { Label, Text } from "@/components/ui/Typography";
import { cn } from "@/lib/utils/cn";

import {
  buildRequest,
  DEFAULT_TIMEOUT_MS,
  ENDPOINTS,
  type EndpointSpec,
  formatRequest,
  type Outcome,
  prettyBody,
  serverTiming,
  SHOWN_HEADERS,
  STATUS_TEXT,
} from "./engine/endpoints";

const control = "min-h-11 w-full border border-border-control bg-bg px-3 py-2 text-body-s text-fg";
const smallAction =
  "min-h-11 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg is-disabled:opacity-40";

interface Entry {
  id: number;
  method: string;
  url: string;
  request: string;
  outcome: Outcome;
}

const exampleValues = (endpoint: EndpointSpec) =>
  Object.fromEntries(endpoint.params.map((p) => [p.name, p.example]));

const tone = (outcome: Outcome): StatusTone =>
  outcome.kind !== "response"
    ? "danger"
    : outcome.status < 300
      ? "live"
      : outcome.status < 500
        ? "warning"
        : "danger";

const label = (outcome: Outcome) =>
  outcome.kind === "timeout"
    ? `Timed out after ${outcome.timeoutMs} ms`
    : outcome.kind === "network"
      ? "Network error"
      : `${outcome.status} ${STATUS_TEXT[outcome.status] ?? ""}`.trim();

/**
 * API Explorer (ADR 0010): sends real requests to this site's local demo
 * endpoints and shows exactly what went out and what came back. Response
 * times are measured, not simulated.
 */
export function ApiExplorer() {
  const [endpointId, setEndpointId] = useState(ENDPOINTS[0]!.id);
  const endpoint = ENDPOINTS.find((e) => e.id === endpointId)!;
  const [values, setValues] = useState<Record<string, string>>(() => exampleValues(ENDPOINTS[0]!));
  const [body, setBody] = useState(ENDPOINTS[0]!.body ?? "");
  const [timeoutMs, setTimeoutMs] = useState(DEFAULT_TIMEOUT_MS);
  const [history, setHistory] = useState<Entry[]>([]);
  const [shown, setShown] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const controller = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const ids = { timeout: useId(), body: useId(), base: useId() };

  useEffect(() => () => controller.current?.abort(), []);

  const request = buildRequest(endpoint, values, body);
  const entry = history.find((h) => h.id === shown) ?? history[0] ?? null;

  const choose = (spec: EndpointSpec) => {
    setEndpointId(spec.id);
    setValues(exampleValues(spec));
    setBody(spec.body ?? "");
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (request.blocking.length > 0 || sending) return;
    const abort = new AbortController();
    controller.current = abort;
    setSending(true);
    setAnnouncement(`Sending ${request.method} ${request.url}…`);
    const outcome = await performRequest(request, timeoutMs, abort);
    controller.current = null;
    setSending(false);
    const id = nextId.current++;
    setHistory((h) =>
      [
        { id, method: request.method, url: request.url, request: formatRequest(request), outcome },
        ...h,
      ].slice(0, 8),
    );
    setShown(id);
    setAnnouncement(`${label(outcome)} in ${Math.round(outcome.durationMs)} ms.`);
  };

  const reset = () => {
    controller.current?.abort();
    choose(ENDPOINTS[0]!);
    setTimeoutMs(DEFAULT_TIMEOUT_MS);
    setHistory([]);
    setShown(null);
    setAnnouncement("Explorer reset.");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {/* Request */}
      <form
        onSubmit={send}
        className="flex min-w-0 flex-col gap-6 border border-border p-4 lg:col-span-6"
        aria-labelledby="explorer-request"
      >
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="explorer-request" className="font-mono text-label text-fg-subtle uppercase">
            Request
          </h2>
          <button type="button" onClick={reset} className={smallAction}>
            Reset
          </button>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-body-s text-fg">Endpoint</legend>
          {ENDPOINTS.map((spec) => (
            <label
              key={spec.id}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-3 border px-3 py-2 transition-feedback has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
                spec.id === endpointId
                  ? "border-fg bg-surface-1"
                  : "border-border is-hover:border-border-strong",
              )}
            >
              <input
                type="radio"
                name="endpoint"
                className="sr-only"
                checked={spec.id === endpointId}
                onChange={() => choose(spec)}
              />
              <span className="w-12 shrink-0 font-mono text-label text-fg-subtle">
                {spec.method}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body-s text-fg">{spec.title}</span>
                <span className="block font-mono text-label break-all text-fg-subtle">
                  {spec.path}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <Text size="body-s" tone="muted">
          {endpoint.description}
        </Text>

        <div className="flex flex-col gap-2">
          <Label as="p">Try a scenario</Label>
          <div className="flex flex-wrap gap-2">
            {endpoint.presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setValues({ ...exampleValues(endpoint), ...preset.values });
                  if (preset.body !== undefined) setBody(preset.body);
                  if (endpoint.id === "slow") setTimeoutMs(DEFAULT_TIMEOUT_MS);
                }}
                className="min-h-11 border border-border-strong px-3 font-mono text-label text-fg-muted uppercase transition-feedback is-hover:border-fg is-hover:text-fg"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {endpoint.params.map((param) => {
          const id = `${ids.base}-${param.name}`;
          return (
            <div key={param.name} className="flex flex-col gap-1">
              <label htmlFor={id} className="text-body-s text-fg">
                <span className="font-mono">{param.label}</span>{" "}
                <span className="text-fg-subtle">({param.in === "path" ? "path" : "query"})</span>
              </label>
              <input
                id={id}
                value={values[param.name] ?? ""}
                placeholder={param.placeholder}
                autoComplete="off"
                spellCheck={false}
                aria-describedby={`${id}-help`}
                onChange={(e) => setValues({ ...values, [param.name]: e.target.value })}
                className={cn(control, "font-mono")}
              />
              <span id={`${id}-help`} className="text-body-s text-fg-subtle">
                {param.help}
              </span>
            </div>
          );
        })}

        {endpoint.method === "POST" && (
          <div className="flex flex-col gap-1">
            <label htmlFor={ids.body} className="text-body-s text-fg">
              JSON body
            </label>
            <textarea
              id={ids.body}
              rows={6}
              value={body}
              spellCheck={false}
              onChange={(e) => setBody(e.target.value)}
              aria-describedby={request.warnings.length ? `${ids.body}-warning` : undefined}
              className={cn(control, "resize-y font-mono")}
            />
            {request.warnings.map((w) => (
              <p key={w} id={`${ids.body}-warning`} className="text-body-s text-status-warning">
                {w}
              </p>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label htmlFor={ids.timeout} className="text-body-s text-fg">
            Client timeout
          </label>
          <select
            id={ids.timeout}
            value={timeoutMs}
            onChange={(e) => setTimeoutMs(Number(e.target.value))}
            className={control}
          >
            {[500, 1000, 1500, 3000].map((t) => (
              <option key={t} value={t}>
                {t.toLocaleString("en-GB")} ms
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <Label as="p">Will send</Label>
          <pre
            tabIndex={0}
            aria-label="Request that will be sent"
            className="overflow-x-auto border border-border bg-surface-1 p-3 font-mono text-code text-fg-muted"
          >
            {formatRequest(request)}
          </pre>
          {request.blocking.map((b) => (
            <p key={b} className="text-body-s text-status-danger">
              {b}
            </p>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={sending || request.blocking.length > 0}>
            {sending ? "Sending…" : "Send request"}
          </Button>
          {sending && (
            <button
              type="button"
              onClick={() => controller.current?.abort()}
              className={smallAction}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Response */}
      <section
        aria-labelledby="explorer-response"
        className="flex min-w-0 flex-col gap-6 border border-border p-4 lg:col-span-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="explorer-response" className="font-mono text-label text-fg-subtle uppercase">
            Response
          </h2>
          <StatusIndicator tone="live" variant="badge" label="Real request · measured" />
        </div>

        {!entry ? (
          <Text size="body-s" tone="muted">
            Send a request to see the status, timing, headers and body. Every request goes to this
            site&apos;s own demo endpoints; nothing is stored.
          </Text>
        ) : (
          <ResponseView entry={entry} />
        )}

        {history.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <Label as="p">Recent requests</Label>
            <ul role="list" className="flex flex-col">
              {history.map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    aria-pressed={entry?.id === h.id}
                    onClick={() => setShown(h.id)}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-3 border-b border-border text-left transition-feedback is-hover:bg-surface-1",
                      entry?.id === h.id && "bg-surface-1",
                    )}
                  >
                    <StatusIndicator
                      tone={tone(h.outcome)}
                      label={
                        h.outcome.kind === "response" ? String(h.outcome.status) : h.outcome.kind
                      }
                    />
                    <span className="min-w-0 flex-1 truncate font-mono text-label text-fg-muted">
                      {h.method} {h.url}
                    </span>
                    <span className="shrink-0 font-mono text-label text-fg-subtle">
                      {Math.round(h.outcome.durationMs)} ms
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

/** Send the request, measuring the round trip; timeouts and failures become outcomes. */
async function performRequest(
  request: ReturnType<typeof buildRequest>,
  timeoutMs: number,
  abort: AbortController,
): Promise<Outcome> {
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    abort.abort();
  }, timeoutMs);
  const started = performance.now();
  try {
    const response = await fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body ?? undefined,
      cache: "no-store",
      signal: abort.signal,
    });
    const text = await response.text();
    return {
      kind: "response",
      status: response.status,
      ok: response.ok,
      durationMs: performance.now() - started,
      serverMs: serverTiming(response.headers.get("server-timing")),
      sizeBytes: new TextEncoder().encode(text).byteLength,
      headers: Object.fromEntries(
        SHOWN_HEADERS.flatMap((h) => {
          const value = response.headers.get(h);
          return value ? [[h, value]] : [];
        }),
      ),
      body: prettyBody(text),
    };
  } catch (error) {
    const durationMs = performance.now() - started;
    if (timedOut) return { kind: "timeout", durationMs, timeoutMs };
    return {
      kind: "network",
      durationMs,
      message: abort.signal.aborted
        ? "cancelled by you"
        : error instanceof Error
          ? error.message
          : "request failed",
    };
  } finally {
    window.clearTimeout(timer);
  }
}

function ResponseView({ entry }: { entry: Entry }) {
  const { outcome } = entry;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <StatusIndicator tone={tone(outcome)} variant="badge" label={label(outcome)} />
        <span className="font-mono text-label text-fg-subtle">
          {entry.method} {entry.url}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="flex flex-col gap-1">
          <Label as="dt">Total time</Label>
          <dd className="font-display text-heading-m text-fg tabular-nums">
            {outcome.durationMs.toFixed(1)} ms
          </dd>
        </div>
        {outcome.kind === "response" && (
          <>
            <div className="flex flex-col gap-1">
              <Label as="dt">Server</Label>
              <dd className="font-display text-heading-m text-fg tabular-nums">
                {outcome.serverMs === null ? "—" : `${outcome.serverMs.toFixed(1)} ms`}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <Label as="dt">Network, other</Label>
              <dd className="font-display text-heading-m text-fg tabular-nums">
                {outcome.serverMs === null
                  ? "—"
                  : `${Math.max(0, outcome.durationMs - outcome.serverMs).toFixed(1)} ms`}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <Label as="dt">Size</Label>
              <dd className="font-display text-heading-m text-fg tabular-nums">
                {outcome.sizeBytes.toLocaleString("en-GB")} B
              </dd>
            </div>
          </>
        )}
      </dl>

      {outcome.kind === "timeout" && (
        <p className="border-l-2 border-status-danger pl-4 text-body-s text-fg-muted">
          The client gave up after {outcome.timeoutMs} ms and cancelled the request with an
          AbortController. Raise the timeout or lower the delay to get a response.
        </p>
      )}
      {outcome.kind === "network" && (
        <p className="border-l-2 border-status-danger pl-4 text-body-s text-fg-muted">
          The request didn&apos;t complete ({outcome.message}). Check your connection and try again.
        </p>
      )}

      {outcome.kind === "response" && (
        <>
          <div className="flex flex-col gap-2">
            <Label as="p">Headers</Label>
            <dl className="flex flex-col gap-1 font-mono text-label">
              {Object.entries(outcome.headers).map(([key, value]) => (
                <div key={key} className="flex flex-wrap gap-x-2">
                  <dt className="text-fg-subtle">{key}:</dt>
                  <dd className="break-all text-fg-muted">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex flex-col gap-2">
            <Label as="p">Body</Label>
            <pre
              tabIndex={0}
              aria-label="Response body"
              className="max-h-96 overflow-auto border border-border bg-surface-1 p-3 font-mono text-code text-fg"
            >
              {outcome.body}
            </pre>
          </div>
        </>
      )}
    </div>
  );
}
