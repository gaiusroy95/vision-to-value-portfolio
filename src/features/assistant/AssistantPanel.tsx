"use client";

import Link from "next/link";
import {
  type FormEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Label, Text } from "@/components/ui/Typography";
import { assistantCopy as copy, suggestedQuestions } from "@/content/assistant";
import { cn } from "@/lib/utils/cn";
import { withInternalLinks } from "@/lib/utils/safe-href";

import { type Recommendation, type SourceLink } from "./engine/answer";
import { LIMITS } from "./engine/guard";
import { type AssistantEvent, type AssistantMode } from "./engine/protocol";

interface Turn {
  id: string;
  question: string;
  requested: AssistantMode;
  status: "loading" | "streaming" | "done" | "error";
  answer: string;
  mode?: AssistantMode;
  guarded?: boolean;
  model?: string;
  recommendations: Recommendation[];
  sources: SourceLink[];
  unsupportedNumbers?: string[];
  error?: string;
}

const STORAGE_KEY = "assistant:conversation:v1";
const newId = () => Math.random().toString(36).slice(2, 10);

const readStored = (): Turn[] => {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const turns = raw ? (JSON.parse(raw) as Turn[]) : [];
    // Session storage is user-controllable: restore only finished turns, and
    // only links that point inside this site.
    return Array.isArray(turns)
      ? turns
          .filter((t) => t && (t.status === "done" || t.status === "error"))
          .map((t) => ({
            ...t,
            recommendations: withInternalLinks<Recommendation>(t.recommendations),
            sources: withInternalLinks<SourceLink>(t.sources),
          }))
      : [];
  } catch {
    return [];
  }
};

const smallAction =
  "min-h-11 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg is-disabled:opacity-40";

/**
 * Portfolio assistant panel (ADR 0011): a modal dialog with suggested
 * questions, a conversation log, recommendations and source links. Every
 * answer is labelled with the mode that actually produced it.
 */
export default function AssistantPanel({
  open,
  onClose,
  aiAvailable,
  aiModel,
}: {
  open: boolean;
  onClose: () => void;
  aiAvailable: boolean;
  aiModel: string | null;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [turns, setTurns] = useState<Turn[]>(() =>
    typeof window === "undefined" ? [] : readStored(),
  );
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState<AssistantMode>("local");
  const [announcement, setAnnouncement] = useState("");
  const started = turns.length > 0;
  const ids = { input: useId(), mode: useId(), title: useId() };
  const busy = turns.some((t) => t.status === "loading" || t.status === "streaming");

  // Open and close the native dialog with the prop.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (busy) return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(turns.slice(-12)));
    } catch {
      /* storage unavailable: the conversation just isn't restored */
    }
  }, [turns, busy]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Follow the newest turn while it loads and streams.
  const last = turns.at(-1);
  useEffect(() => {
    logRef.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [turns.length, last?.status, last?.answer.length]);

  const update = useCallback((id: string, patch: Partial<Turn> | ((t: Turn) => Partial<Turn>)) => {
    setTurns((all) =>
      all.map((t) =>
        t.id === id ? { ...t, ...(typeof patch === "function" ? patch(t) : patch) } : t,
      ),
    );
  }, []);

  const ask = useCallback(
    async (text: string, requested: AssistantMode = mode) => {
      const trimmed = text.trim().slice(0, LIMITS.maxQuestionChars);
      if (!trimmed || busy) return;
      const turn: Turn = {
        id: newId(),
        question: trimmed,
        requested,
        status: "loading",
        answer: "",
        recommendations: [],
        sources: [],
      };
      const history = turns
        .filter((t) => t.status === "done")
        .slice(-LIMITS.maxHistoryTurns / 2)
        .flatMap((t) => [
          { role: "user" as const, content: t.question.slice(0, LIMITS.maxHistoryChars) },
          { role: "assistant" as const, content: t.answer.slice(0, LIMITS.maxHistoryChars) },
        ]);
      setTurns((all) => [...all, turn]);
      setQuestion("");
      setAnnouncement(copy.thinking);

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const response = await fetch("/api/assistant", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            question: trimmed,
            mode: requested,
            history: requested === "ai" ? history : [],
          }),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          const body = (await response.json().catch(() => null)) as { message?: string } | null;
          update(turn.id, { status: "error", error: body?.message ?? copy.error });
          setAnnouncement(body?.message ?? copy.error);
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
            const event = JSON.parse(raw) as AssistantEvent;
            if (event.type === "meta") {
              update(turn.id, {
                status: "streaming",
                mode: event.mode,
                guarded: event.guarded,
                model: event.model,
                // Defence in depth: the server only sends site paths.
                recommendations: withInternalLinks<Recommendation>(event.recommendations),
                sources: withInternalLinks<SourceLink>(event.sources),
              });
            } else if (event.type === "delta") {
              answer += event.text;
              update(turn.id, { answer });
            } else if (event.type === "done") {
              update(turn.id, {
                status: "done",
                answer,
                unsupportedNumbers: event.unsupportedNumbers,
              });
              setAnnouncement("Answer ready.");
            } else {
              update(turn.id, { status: "error", answer, error: event.message });
              setAnnouncement(event.message);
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
          setAnnouncement(copy.error);
        }
      } finally {
        abortRef.current = null;
      }
    },
    [busy, mode, turns, update],
  );

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void ask(question);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void ask(question);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={ids.title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialogRef.current?.close();
      }}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-none border-border bg-bg p-0 text-fg backdrop:bg-bg/70 sm:max-w-media sm:border-l"
    >
      <div className="flex h-full flex-col">
        <header className="flex flex-col gap-3 border-b border-border px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 id={ids.title} className="font-display text-heading-m text-fg">
                {copy.title}
              </h2>
              {/* Once a conversation starts, the intro has done its job: collapse it
                  so the answers get the space on small phones. */}
              <Text size="body-s" tone="muted" className={cn(started && "hidden sm:block")}>
                {copy.intro}
              </Text>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={copy.close}
              className={smallAction}
            >
              Close
            </button>
          </div>
          {aiAvailable ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">Answer mode</legend>
              <div className="flex">
                {(["local", "ai"] as const).map((value) => (
                  <label
                    key={value}
                    className={cn(
                      "flex min-h-11 flex-1 cursor-pointer items-center justify-center border px-3 font-mono text-label uppercase transition-feedback first:border-r-0 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
                      mode === value
                        ? "border-fg bg-fg text-bg"
                        : "border-border-strong text-fg-muted",
                      busy && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <input
                      type="radio"
                      name={ids.mode}
                      value={value}
                      checked={mode === value}
                      disabled={busy}
                      onChange={() => setMode(value)}
                      className="sr-only"
                    />
                    {copy.modes[value].label}
                  </label>
                ))}
              </div>
              <p className={cn("text-body-s text-fg-subtle", started && "hidden sm:block")}>
                {copy.modes[mode].description}
                {mode === "ai" && aiModel ? ` Model: ${aiModel}.` : ""}
              </p>
            </fieldset>
          ) : (
            <p className={cn("text-body-s text-fg-subtle", started && "hidden sm:block")}>
              {copy.modes.local.description}
            </p>
          )}
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {turns.length === 0 ? (
            <div className="flex flex-col gap-4">
              <Label as="p">Try asking</Label>
              <ul role="list" className="flex flex-col gap-2">
                {suggestedQuestions.map((q) => (
                  <li key={q}>
                    <button
                      type="button"
                      onClick={() => void ask(q)}
                      className="min-h-11 w-full border border-border px-4 py-2 text-left text-body-s text-fg-muted transition-feedback is-hover:border-fg is-hover:text-fg"
                    >
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              <div role="log" aria-label="Conversation">
                <ol ref={logRef} role="list" className="flex flex-col gap-8">
                  {turns.map((turn) => (
                    <TurnView
                      key={turn.id}
                      turn={turn}
                      onNavigate={() => dialogRef.current?.close()}
                      onRetry={() => {
                        setTurns((all) => all.filter((t) => t.id !== turn.id));
                        void ask(turn.question, turn.requested);
                      }}
                    />
                  ))}
                </ol>
              </div>
              {/* Outside the log region, so it isn't announced as a message. */}
              <p className="mt-8 border-t border-border pt-4 text-body-s text-fg-subtle sm:hidden">
                {copy.privacy}
              </p>
            </>
          )}
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {announcement}
        </p>

        <form onSubmit={onSubmit} className="flex flex-col gap-2 border-t border-border px-5 py-4">
          <label htmlFor={ids.input} className="sr-only">
            Your question
          </label>
          <textarea
            id={ids.input}
            ref={inputRef}
            rows={2}
            value={question}
            maxLength={LIMITS.maxQuestionChars}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={copy.placeholder}
            aria-describedby={`${ids.input}-hint`}
            className="w-full resize-none border border-border-control bg-bg px-3 py-2 text-body-s text-fg placeholder:text-fg-subtle"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span id={`${ids.input}-hint`} className="font-mono text-label text-fg-subtle">
              {question.length}/{LIMITS.maxQuestionChars} · Enter to ask
            </span>
            <div className="flex items-center gap-4">
              {turns.length > 0 && !busy && (
                <button
                  type="button"
                  onClick={() => {
                    setTurns([]);
                    setAnnouncement("Conversation cleared.");
                  }}
                  className={smallAction}
                >
                  {copy.clear}
                </button>
              )}
              {busy ? (
                <Button variant="secondary" plain onClick={() => abortRef.current?.abort()}>
                  Stop
                </Button>
              ) : (
                <Button type="submit" disabled={!question.trim()}>
                  {copy.send}
                </Button>
              )}
            </div>
          </div>
          {/* The privacy note stays in view before the first question; after
              that it moves into the scrolling conversation on phones. */}
          <p className={cn("text-body-s text-fg-subtle", started && "hidden sm:block")}>
            {copy.privacy}
          </p>
        </form>
      </div>
    </dialog>
  );
}

function TurnView({
  turn,
  onNavigate,
  onRetry,
}: {
  turn: Turn;
  onNavigate: () => void;
  onRetry: () => void;
}) {
  const badge =
    turn.mode === "ai"
      ? { tone: "live" as const, label: `AI answer · ${turn.model ?? "model"}` }
      : turn.guarded
        ? { tone: "neutral" as const, label: "Answered from portfolio rules" }
        : { tone: "info" as const, label: copy.modes.local.label };

  return (
    <li className="flex flex-col gap-3">
      <div className="self-end text-right">
        <Label>You</Label>
        <p className="text-body-s text-fg">{turn.question}</p>
      </div>
      <article
        aria-label={`Answer to: ${turn.question}`}
        className="flex flex-col gap-3 border-l-2 border-border-strong pl-4"
      >
        {turn.mode && (
          <StatusIndicator
            tone={badge.tone}
            variant="badge"
            label={badge.label}
            className="self-start"
          />
        )}
        {turn.status === "loading" && (
          <p className="font-mono text-label text-fg-subtle uppercase">{copy.thinking}</p>
        )}
        {turn.answer && (
          <p
            className="text-body-s whitespace-pre-line text-fg"
            aria-busy={turn.status === "streaming"}
          >
            {turn.answer}
          </p>
        )}
        {turn.unsupportedNumbers && turn.unsupportedNumbers.length > 0 && (
          <p className="border-l-2 border-status-warning pl-3 text-body-s text-fg-muted">
            {copy.notices.unsupportedNumbers} ({turn.unsupportedNumbers.join(", ")})
          </p>
        )}
        {turn.status === "error" && (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <StatusIndicator tone="danger" label="Error" />
            <span className="text-body-s text-fg-muted">{turn.error}</span>
            <Button variant="ghost" onClick={onRetry}>
              {copy.retry}
            </Button>
          </div>
        )}
        {turn.recommendations.length > 0 && (
          <div className="flex flex-col gap-2">
            <Label as="p">{copy.recommendations}</Label>
            <ul role="list" className="flex flex-col gap-2">
              {turn.recommendations.map((rec) => (
                <li key={rec.slug} className="flex flex-col gap-1 border border-border p-3">
                  <Link
                    href={rec.href}
                    onClick={onNavigate}
                    className="text-body-s font-medium text-accent-signal underline-offset-4 is-hover:underline"
                  >
                    {rec.name} case study
                  </Link>
                  <span className="text-body-s text-fg-muted">{rec.description}</span>
                  {rec.labHref && (
                    <Link
                      href={rec.labHref}
                      onClick={onNavigate}
                      className="self-start text-body-s text-fg-subtle underline underline-offset-4 is-hover:text-fg"
                    >
                      Try the {rec.name} demo
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        {turn.sources.length > 0 && turn.status !== "loading" && (
          <div className="flex flex-col gap-1">
            <Label as="p">{copy.sources}</Label>
            <ul role="list" className="flex flex-wrap gap-x-4 gap-y-1">
              {turn.sources.map((source) => (
                <li key={source.href}>
                  <Link
                    href={source.href}
                    onClick={onNavigate}
                    className="text-body-s text-fg-muted underline decoration-border-strong underline-offset-4 is-hover:text-fg"
                  >
                    {source.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </li>
  );
}
