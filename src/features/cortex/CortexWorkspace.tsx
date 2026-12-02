"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Label, Text } from "@/components/ui/Typography";
import {
  type CortexDocument,
  type DocumentId,
  documents,
  suggestedQuestions,
} from "@/features/cortex/corpus";
import { composeExtractiveAnswer, type Source, toSources } from "@/features/cortex/engine/answer";
import { auditCitations, parseCitations } from "@/features/cortex/engine/citations";
import { LIMITS } from "@/features/cortex/engine/limits";
import { type CortexEvent } from "@/features/cortex/engine/protocol";
import { getIndex } from "@/features/cortex/engine/retrieve";
import { tokenize } from "@/features/cortex/engine/text";
import { useHydrated } from "@/lib/hooks/useMediaQuery";
import { cn } from "@/lib/utils/cn";

/* ── Types ───────────────────────────────────────────────────────────── */

type Mode = "demo" | "live";
type TurnStatus = "retrieving" | "streaming" | "done" | "error";

interface Turn {
  id: string;
  question: string;
  mode: Mode;
  status: TurnStatus;
  answer: string;
  sources: Source[];
  documentIds: DocumentId[];
  retrievalMs?: number;
  model?: string;
  usage?: { inputTokens: number; outputTokens: number };
  citations?: { valid: number[]; invalid: number[] };
  error?: string;
}

interface CortexWorkspaceProps {
  liveAvailable: boolean;
  liveModel: string | null;
}

const STORAGE_KEY = "cortex:conversation:v1";

const readStoredTurns = (): Turn[] => {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const turns = raw ? (JSON.parse(raw) as Turn[]) : [];
    return Array.isArray(turns)
      ? turns.filter((t) => t.status === "done" || t.status === "error")
      : [];
  } catch {
    return [];
  }
};

const newId = () => Math.random().toString(36).slice(2, 10);

/* ── Workspace ───────────────────────────────────────────────────────── */

/**
 * Cortex workspace. Demo mode runs entirely in the browser (deterministic
 * retrieval + extractive answers, labelled SIMULATION). Live mode streams a
 * model answer from /api/cortex; retrieval happens on the server there too.
 */
export function CortexWorkspace({ liveAvailable, liveModel }: CortexWorkspaceProps) {
  const hydrated = useHydrated();
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<Mode>("demo");
  const [selected, setSelected] = useState<DocumentId[]>(() => documents.map((d) => d.id));
  const [turns, setTurns] = useState<Turn[]>(() =>
    typeof window === "undefined" ? [] : readStoredTurns(),
  );
  const [question, setQuestion] = useState("");
  const [activeTurnId, setActiveTurnId] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLOListElement>(null);

  const busy = turns.some((t) => t.status === "retrieving" || t.status === "streaming");
  const visibleTurns = hydrated ? turns : [];
  const activeTurn =
    visibleTurns.find((t) => t.id === activeTurnId) ??
    visibleTurns.findLast((t) => t.sources.length > 0);

  // Persist finished turns for this browser session (best effort).
  useEffect(() => {
    if (busy) return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(turns.slice(-20)));
    } catch {
      /* storage unavailable: conversation simply isn't restored */
    }
  }, [turns, busy]);

  // Stop timers and requests on unmount.
  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (timerRef.current) window.clearInterval(timerRef.current);
    },
    [],
  );

  // Keep the newest message in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [turns.length]);

  const update = useCallback(
    (id: string, patch: Partial<Turn> | ((turn: Turn) => Partial<Turn>)) => {
      setTurns((all) =>
        all.map((turn) =>
          turn.id === id
            ? { ...turn, ...(typeof patch === "function" ? patch(turn) : patch) }
            : turn,
        ),
      );
    },
    [],
  );

  const finish = useCallback(
    (id: string, patch: Partial<Turn>) => {
      update(id, { status: "done", ...patch });
      const cited = patch.citations?.valid.length ?? 0;
      setAnnouncement(
        cited > 0
          ? `Answer ready, citing ${cited} source${cited > 1 ? "s" : ""}.`
          : "Answer ready.",
      );
    },
    [update],
  );

  /* Demo mode: deterministic, in the browser, explicitly a simulation. */
  const runDemo = useCallback(
    (turn: Turn) => {
      const started = performance.now();
      const sources = toSources(
        getIndex().search(turn.question, {
          documentIds: turn.documentIds,
          limit: LIMITS.maxSources,
        }),
      );
      const retrievalMs = Math.round((performance.now() - started) * 100) / 100;
      const { text } = composeExtractiveAnswer(turn.question, sources);
      const citations = auditCitations(text, sources.length);
      update(turn.id, { sources, retrievalMs, status: "streaming" });
      setActiveTurnId(turn.id);

      if (reducedMotion) {
        finish(turn.id, { answer: text, citations });
        return;
      }
      // Simulated streaming: reveal the already-composed answer word by word.
      const words = text.split(" ");
      let shown = 0;
      timerRef.current = window.setInterval(() => {
        shown = Math.min(words.length, shown + 2);
        update(turn.id, { answer: words.slice(0, shown).join(" ") });
        if (shown >= words.length) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          timerRef.current = null;
          finish(turn.id, { answer: text, citations });
        }
      }, 24);
    },
    [finish, reducedMotion, update],
  );

  /* Live mode: stream NDJSON events from the server. */
  const runLive = useCallback(
    async (turn: Turn, history: Turn[]) => {
      const controller = new AbortController();
      abortRef.current = controller;
      const pastTurns = history
        .filter((t) => t.status === "done")
        .slice(-LIMITS.maxHistoryTurns / 2)
        .flatMap((t) => [
          { role: "user" as const, content: t.question.slice(0, LIMITS.maxHistoryChars) },
          { role: "assistant" as const, content: t.answer.slice(0, LIMITS.maxHistoryChars) },
        ]);
      try {
        const response = await fetch("/api/cortex", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            question: turn.question,
            documentIds: turn.documentIds,
            history: pastTurns,
          }),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          const body = (await response.json().catch(() => null)) as { message?: string } | null;
          update(turn.id, { status: "error", error: body?.message ?? "The request failed." });
          return;
        }
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        let answer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const raw of lines) {
            if (!raw.trim()) continue;
            const event = JSON.parse(raw) as CortexEvent;
            if (event.type === "meta") {
              update(turn.id, {
                sources: event.sources,
                retrievalMs: event.retrievalMs,
                model: event.model,
                status: "streaming",
              });
              setActiveTurnId(turn.id);
            } else if (event.type === "delta") {
              answer += event.text;
              update(turn.id, { answer });
            } else if (event.type === "done") {
              finish(turn.id, { answer, citations: event.citations, usage: event.usage });
            } else {
              update(turn.id, { status: "error", answer, error: event.message });
            }
          }
        }
      } catch {
        if (controller.signal.aborted) {
          update(turn.id, (t) => ({
            status: "done",
            answer: t.answer ? `${t.answer} …` : "Stopped.",
          }));
        } else {
          update(turn.id, {
            status: "error",
            error: "Connection lost. Check your network and try again.",
          });
        }
      } finally {
        abortRef.current = null;
      }
    },
    [finish, update],
  );

  const ask = useCallback(
    (text: string, documentIds: DocumentId[] = selected) => {
      const trimmed = text.trim().slice(0, LIMITS.maxQuestionChars);
      if (!trimmed || busy || documentIds.length === 0) return;
      const turn: Turn = {
        id: newId(),
        question: trimmed,
        mode,
        status: "retrieving",
        answer: "",
        sources: [],
        documentIds: [...documentIds],
      };
      const history = turns;
      setTurns((all) => [...all, turn]);
      setQuestion("");
      setActiveCitation(null);
      setAnnouncement("");
      if (mode === "live") void runLive(turn, history);
      else runDemo(turn);
    },
    [busy, mode, runDemo, runLive, selected, turns],
  );

  const stop = () => {
    abortRef.current?.abort();
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
      setTurns((all) =>
        all.map((t) =>
          t.status === "streaming" ? { ...t, status: "done", answer: `${t.answer} …` } : t,
        ),
      );
    }
  };

  const retry = (turn: Turn) => {
    // Re-ask with the documents the failed question used (no stale closure).
    setTurns((all) => all.filter((t) => t.id !== turn.id));
    setSelected(turn.documentIds);
    ask(turn.question, turn.documentIds);
  };

  const clear = () => {
    stop();
    setTurns([]);
    setActiveTurnId(null);
    setActiveCitation(null);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    ask(question);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      ask(question);
    }
  };

  const showCitation = (turnId: string, n: number) => {
    setActiveTurnId(turnId);
    setActiveCitation(n);
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`source-${turnId}-${n}`);
      el?.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
      el?.focus({ preventScroll: true });
    });
  };

  const toggleDocument = (id: DocumentId) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((d) => d !== id) : [...current, id],
    );

  return (
    <div className="flex flex-col gap-6" data-ready={hydrated || undefined}>
      <ModeBar
        mode={mode}
        onChange={setMode}
        liveAvailable={liveAvailable}
        liveModel={liveModel}
        disabled={busy}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <DocumentLibrary
          selected={selected}
          onToggle={toggleDocument}
          onSelectAll={() => setSelected(documents.map((d) => d.id))}
          onClear={() => setSelected([])}
          disabled={busy}
        />

        <section
          aria-labelledby="cortex-conversation"
          className="flex min-w-0 flex-col border border-border bg-surface-1 md:col-span-6"
        >
          <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
            <h2 id="cortex-conversation" className="font-mono text-label text-fg-subtle uppercase">
              Conversation
            </h2>
            {visibleTurns.length > 0 && (
              <button
                type="button"
                onClick={clear}
                className="min-h-11 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg"
              >
                Clear
              </button>
            )}
          </header>

          <div className="flex min-h-96 flex-1 flex-col px-5 py-6">
            {visibleTurns.length === 0 ? (
              <EmptyState
                disabled={selected.length === 0}
                onAsk={(q) => {
                  setQuestion(q);
                  ask(q);
                }}
              />
            ) : (
              <ol
                ref={logRef}
                role="log"
                aria-label="Questions and answers"
                className="flex flex-col gap-10"
              >
                {visibleTurns.map((turn) => (
                  <TurnView
                    key={turn.id}
                    turn={turn}
                    active={turn.id === activeTurn?.id}
                    onCite={(n) => showCitation(turn.id, n)}
                    onSelect={() => setActiveTurnId(turn.id)}
                    onRetry={() => retry(turn)}
                  />
                ))}
              </ol>
            )}
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            {announcement}
          </p>

          <Composer
            value={question}
            onChange={setQuestion}
            onSubmit={onSubmit}
            onKeyDown={onKeyDown}
            onStop={stop}
            busy={busy}
            disabled={selected.length === 0}
            inputRef={inputRef}
          />
        </section>

        <SourcesPanel turn={activeTurn} activeCitation={activeCitation} />
      </div>
    </div>
  );
}

/* ── Mode bar ────────────────────────────────────────────────────────── */

function ModeBar({
  mode,
  onChange,
  liveAvailable,
  liveModel,
  disabled,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
  liveAvailable: boolean;
  liveModel: string | null;
  disabled: boolean;
}) {
  const name = useId();
  const options: { value: Mode; label: string; available: boolean }[] = [
    { value: "demo", label: "Demo · Simulation", available: true },
    { value: "live", label: "Live AI", available: liveAvailable },
  ];
  return (
    <div className="flex flex-col gap-4 border border-border p-4 md:flex-row md:items-center md:justify-between md:gap-8">
      <fieldset className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <legend className="mb-2 font-mono text-label text-fg-subtle uppercase sm:float-left sm:mr-4 sm:mb-0">
          Mode
        </legend>
        <div className="flex">
          {options.map((option) => {
            const checked = mode === option.value;
            return (
              <label
                key={option.value}
                className={cn(
                  "relative inline-flex min-h-11 cursor-pointer items-center border px-4 font-mono text-label uppercase transition-feedback first:border-r-0",
                  checked ? "border-fg bg-fg text-bg" : "border-border-strong text-fg-muted",
                  (!option.available || disabled) && "cursor-not-allowed opacity-50",
                )}
              >
                <input
                  type="radio"
                  name={name}
                  value={option.value}
                  checked={checked}
                  disabled={!option.available || disabled}
                  onChange={() => onChange(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="text-body-s text-fg-muted md:max-w-media md:text-right">
        {mode === "demo" ? (
          <>
            <strong className="font-medium text-fg">Simulation.</strong> Answers are assembled by
            deterministic code from passages retrieved in your browser. No language model is
            involved.
          </>
        ) : (
          <>
            <strong className="font-medium text-fg">Live AI.</strong> Answers are generated by{" "}
            {liveModel} on the server from passages retrieved there. Check every answer against its
            cited sources.
          </>
        )}
        {!liveAvailable && mode === "demo" && (
          <span className="mt-1 block text-fg-subtle">
            Live AI is not configured on this deployment.
          </span>
        )}
      </p>
    </div>
  );
}

/* ── Document library ────────────────────────────────────────────────── */

function DocumentLibrary({
  selected,
  onToggle,
  onSelectAll,
  onClear,
  disabled,
}: {
  selected: DocumentId[];
  onToggle: (id: DocumentId) => void;
  onSelectAll: () => void;
  onClear: () => void;
  disabled: boolean;
}) {
  return (
    <section aria-labelledby="cortex-library" className="flex flex-col gap-4 md:col-span-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="cortex-library" className="font-mono text-label text-fg-subtle uppercase">
          Library · {selected.length}/{documents.length}
        </h2>
        <div className="flex gap-3 font-mono text-label uppercase">
          <button
            type="button"
            onClick={onSelectAll}
            disabled={disabled}
            className="min-h-11 text-fg-muted underline decoration-border-strong underline-offset-4 is-hover:text-fg is-disabled:opacity-40"
          >
            All
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            className="min-h-11 text-fg-muted underline decoration-border-strong underline-offset-4 is-hover:text-fg is-disabled:opacity-40"
          >
            None
          </button>
        </div>
      </div>
      <ul role="list" className="flex flex-col border-t border-border">
        {documents.map((document) => (
          <DocumentRow
            key={document.id}
            document={document}
            checked={selected.includes(document.id)}
            onToggle={() => onToggle(document.id)}
            disabled={disabled}
          />
        ))}
      </ul>
      <p className="text-body-s text-fg-subtle">
        Synthetic documents for a fictional company. Safe to explore.
      </p>
    </section>
  );
}

function DocumentRow({
  document,
  checked,
  onToggle,
  disabled,
}: {
  document: CortexDocument;
  checked: boolean;
  onToggle: () => void;
  disabled: boolean;
}) {
  return (
    <li className="border-b border-border">
      <label
        className={cn("group/doc flex cursor-pointer gap-3 py-3", disabled && "cursor-not-allowed")}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          disabled={disabled}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            "mt-1 flex size-4 shrink-0 items-center justify-center border transition-feedback peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus",
            checked ? "border-accent-signal bg-accent-signal" : "border-border-control",
          )}
        >
          {checked && <span className="size-1.5 bg-on-signal" />}
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <span
            className={cn(
              "text-body-s font-medium transition-feedback",
              checked ? "text-fg" : "text-fg-muted",
            )}
          >
            {document.title}
          </span>
          <span className="font-mono text-label text-fg-subtle uppercase">
            {document.kind} · {document.sections.length} sections · {document.updated}
          </span>
        </span>
      </label>
    </li>
  );
}

/* ── Conversation ────────────────────────────────────────────────────── */

function EmptyState({ onAsk, disabled }: { onAsk: (question: string) => void; disabled: boolean }) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <div className="flex flex-col gap-2">
        <p className="font-display text-heading-l text-fg">Ask the library a question.</p>
        <Text size="body-s" tone="muted">
          {disabled
            ? "Select at least one document to start."
            : "Answers quote the retrieved passages and cite each one. Try one of these:"}
        </Text>
      </div>
      <ul role="list" className="flex flex-wrap gap-2">
        {suggestedQuestions.map((suggestion) => (
          <li key={suggestion}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAsk(suggestion)}
              className="min-h-11 rounded-pill border border-border-strong px-4 py-2 text-left text-body-s text-fg-muted transition-feedback is-hover:border-fg is-hover:text-fg is-disabled:opacity-40"
            >
              {suggestion}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TurnView({
  turn,
  active,
  onCite,
  onSelect,
  onRetry,
}: {
  turn: Turn;
  active: boolean;
  onCite: (n: number) => void;
  onSelect: () => void;
  onRetry: () => void;
}) {
  const segments = parseCitations(turn.answer, turn.sources.length);
  const meta = [
    `${turn.sources.length} passage${turn.sources.length === 1 ? "" : "s"}`,
    turn.retrievalMs !== undefined ? `retrieval ${turn.retrievalMs} ms` : null,
    turn.usage ? `${turn.usage.inputTokens} in / ${turn.usage.outputTokens} out tokens` : null,
  ].filter(Boolean);

  return (
    <li className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 self-end text-right md:max-w-caption lg:max-w-media">
        <Label>You</Label>
        <p className="text-body text-fg">{turn.question}</p>
      </div>

      <article
        aria-label={`Answer to: ${turn.question}`}
        className={cn(
          "flex flex-col gap-3 border-l-2 pl-4 transition-feedback",
          active ? "border-accent-signal" : "border-border",
        )}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Label tone="default">Cortex</Label>
          {turn.mode === "demo" ? (
            <StatusIndicator tone="info" label="Simulation" variant="badge" />
          ) : (
            <StatusIndicator
              tone="live"
              label={`Live AI · ${turn.model ?? "model"}`}
              variant="badge"
            />
          )}
        </div>

        {turn.status === "retrieving" && (
          <p className="font-mono text-label text-fg-subtle uppercase" aria-live="polite">
            Searching {turn.documentIds.length} document{turn.documentIds.length === 1 ? "" : "s"}…
          </p>
        )}

        {turn.answer && (
          <p className="text-body text-fg" aria-busy={turn.status === "streaming"}>
            {segments.map((segment, i) =>
              segment.type === "text" ? (
                <span key={i}>{segment.text}</span>
              ) : segment.valid ? (
                <button
                  key={i}
                  type="button"
                  onClick={() => onCite(segment.n)}
                  aria-label={`Source ${segment.n}: ${turn.sources[segment.n - 1]?.documentTitle}, ${turn.sources[segment.n - 1]?.heading}`}
                  className="mx-0.5 inline-flex min-h-6 min-w-6 items-center justify-center border border-accent-signal px-1 align-baseline font-mono text-label text-accent-signal transition-feedback is-hover:bg-accent-signal is-hover:text-on-signal"
                >
                  {segment.n}
                </button>
              ) : (
                <span
                  key={i}
                  title="This citation does not match a retrieved source"
                  className="mx-0.5 font-mono text-label text-status-danger line-through"
                >
                  [{segment.n}]
                </span>
              ),
            )}
            {turn.status === "streaming" && (
              <span
                aria-hidden="true"
                className="ml-1 inline-block h-4 w-2 translate-y-0.5 bg-accent-signal"
              />
            )}
          </p>
        )}

        {turn.status === "error" && (
          <div className="flex flex-wrap items-center gap-4" role="alert">
            <StatusIndicator tone="danger" label="Error" />
            <span className="text-body-s text-fg-muted">{turn.error}</span>
            <Button variant="ghost" onClick={onRetry}>
              Try again
            </Button>
          </div>
        )}

        {turn.citations && turn.citations.invalid.length > 0 && (
          <p className="text-body-s text-status-danger">
            {turn.citations.invalid.length} citation{turn.citations.invalid.length > 1 ? "s" : ""}{" "}
            did not match a retrieved source and {turn.citations.invalid.length > 1 ? "are" : "is"}{" "}
            struck through.
          </p>
        )}

        {(turn.status === "done" || turn.status === "streaming") && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-mono text-label text-fg-subtle uppercase">
              {meta.join(" · ")}
            </span>
            {turn.sources.length > 0 && !active && (
              <button
                type="button"
                onClick={onSelect}
                className="min-h-11 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 is-hover:text-fg"
              >
                Show sources
              </button>
            )}
          </div>
        )}
      </article>
    </li>
  );
}

function Composer({
  value,
  onChange,
  onSubmit,
  onKeyDown,
  onStop,
  busy,
  disabled,
  inputRef,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onStop: () => void;
  busy: boolean;
  disabled: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const id = useId();
  const counterId = `${id}-count`;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 border-t border-border p-4">
      <label htmlFor={id} className="sr-only">
        Your question
      </label>
      <textarea
        id={id}
        ref={inputRef}
        rows={2}
        value={value}
        maxLength={LIMITS.maxQuestionChars}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        disabled={disabled}
        aria-describedby={counterId}
        placeholder={
          disabled
            ? "Select a document first"
            : "Ask about leave, security, support, incidents or the product…"
        }
        className="w-full resize-none border border-border-control bg-bg px-3 py-2 text-body text-fg placeholder:text-fg-subtle disabled:opacity-50"
      />
      <div className="flex items-center justify-between gap-4">
        <span id={counterId} className="font-mono text-label text-fg-subtle">
          {value.length}/{LIMITS.maxQuestionChars} · Enter to send
        </span>
        {busy ? (
          <Button variant="secondary" onClick={onStop} plain>
            Stop
          </Button>
        ) : (
          <Button type="submit" disabled={disabled || value.trim().length === 0}>
            Ask
          </Button>
        )}
      </div>
    </form>
  );
}

/* ── Sources panel ───────────────────────────────────────────────────── */

function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  const set = useMemo(() => new Set(terms), [terms]);
  return (
    <>
      {text.split(/(\w+)/).map((part, i) => {
        const term = /\w/.test(part) ? tokenize(part)[0] : undefined;
        return term && set.has(term) ? (
          <mark
            key={i}
            className="bg-transparent text-fg underline decoration-accent-signal decoration-2 underline-offset-2"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        );
      })}
    </>
  );
}

function SourcesPanel({
  turn,
  activeCitation,
}: {
  turn: Turn | undefined;
  activeCitation: number | null;
}) {
  return (
    <aside
      aria-labelledby="cortex-sources"
      className="flex flex-col gap-4 md:sticky md:top-28 md:col-span-3 md:self-start"
    >
      <h2 id="cortex-sources" className="font-mono text-label text-fg-subtle uppercase">
        Sources{turn ? ` · ${turn.sources.length}` : ""}
      </h2>
      {!turn || turn.sources.length === 0 ? (
        <Text size="body-s" tone="subtle">
          The passages behind each answer appear here, exactly as retrieved.
        </Text>
      ) : (
        <ol role="list" className="flex flex-col gap-3">
          {turn.sources.map((source) => (
            <li key={source.n}>
              <article
                id={`source-${turn.id}-${source.n}`}
                tabIndex={-1}
                aria-label={`Source ${source.n}: ${source.documentTitle}, ${source.heading}`}
                className={cn(
                  "flex flex-col gap-2 border p-4 transition-feedback",
                  activeCitation === source.n
                    ? "border-accent-signal bg-surface-2"
                    : "border-border",
                )}
              >
                <div className="flex items-baseline gap-2">
                  <span className="inline-flex min-w-6 justify-center border border-accent-signal px-1 font-mono text-label text-accent-signal">
                    {source.n}
                  </span>
                  <span className="text-body-s font-medium text-fg">{source.documentTitle}</span>
                </div>
                <span className="font-mono text-label text-fg-subtle uppercase">
                  {source.heading} · score {source.score}
                </span>
                <blockquote className="text-body-s text-fg-muted">
                  <Highlighted text={source.text} terms={source.matchedTerms} />
                </blockquote>
              </article>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
