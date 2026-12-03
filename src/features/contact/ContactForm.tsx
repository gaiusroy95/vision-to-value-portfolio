"use client";

import { useSearchParams } from "next/navigation";
import {
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Text } from "@/components/ui/Typography";
import { contactCopy, INTENT_TO_TYPE } from "@/content/contact";
import { cn } from "@/lib/utils/cn";
import { type ObjectiveId } from "@/types/content";

import {
  buildMailto,
  type ContactErrors,
  type ContactInput,
  isOpportunity,
  LIMITS,
  OPPORTUNITIES,
  plainTextFor,
  TIMELINES,
  validateContact,
} from "./engine/contact";

const copy = contactCopy;
const control =
  "min-h-11 w-full border border-border-control bg-bg px-3 py-2 text-body text-fg placeholder:text-fg-subtle";
const FIELD_ORDER: (keyof ContactInput)[] = [
  "name",
  "email",
  "company",
  "type",
  "message",
  "timeline",
];

export type ContactStatus =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "sent"; email: string }
  | { kind: "failed"; message: string }
  | { kind: "mailto"; href: string; text: string; truncated: boolean };

const EMPTY: ContactInput = {
  name: "",
  email: "",
  company: "",
  type: "",
  message: "",
  timeline: "",
};

/**
 * Contact form (ADR 0014).
 * - `deliver`: posts to /api/contact; "sent" only when the server says so.
 * - `mailto`: validates, then hands the message to the visitor's email app;
 *   it says plainly that the site hasn't sent anything.
 */
export function ContactForm({
  mode,
  email,
  initialStatus = { kind: "idle" },
}: {
  mode: "deliver" | "mailto";
  email: string | null;
  /** Design-system preview only: render a result state directly. */
  initialStatus?: ContactStatus;
}) {
  const params = useSearchParams();
  const requested = params.get("type") ?? "";
  const intent = params.get("intent") as ObjectiveId | null;
  const initialType = isOpportunity(requested)
    ? requested
    : intent
      ? (INTENT_TO_TYPE[intent] ?? "")
      : "";

  const [values, setValues] = useState<ContactInput>({ ...EMPTY, type: initialType });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<ContactStatus>(initialStatus);
  const [copied, setCopied] = useState(false);
  const startedAt = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const base = useId();

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (status.kind !== "idle" && status.kind !== "submitting") resultRef.current?.focus();
  }, [status.kind]);

  const set = (key: keyof ContactInput, value: string) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (errors[key]) {
      const check = validateContact(next);
      setErrors(check.ok ? {} : check.errors);
    }
  };

  const id = (key: string) => `${base}-${key}`;
  const describedBy = (key: keyof ContactInput, hint?: boolean) =>
    [hint && `${id(key)}-hint`, errors[key] && `${id(key)}-error`].filter(Boolean).join(" ") ||
    undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (status.kind === "submitting") return;
    const check = validateContact(values);
    if (!check.ok) {
      setErrors(check.errors);
      window.requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setErrors({});

    if (mode === "mailto") {
      if (!email) return;
      const { href, truncated } = buildMailto(email, check.data);
      setStatus({ kind: "mailto", href, truncated, text: plainTextFor(check.data) });
      return;
    }

    setStatus({ kind: "submitting" });
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...values,
          website: honeypot.current?.value ?? "",
          startedAt: startedAt.current,
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        fields?: ContactErrors;
      } | null;
      if (response.ok && body?.ok === true) {
        setStatus({ kind: "sent", email: check.data.email });
        return;
      }
      if (body?.fields) {
        setErrors(body.fields);
        setStatus({ kind: "idle" });
        window.requestAnimationFrame(() => summaryRef.current?.focus());
        return;
      }
      setStatus({ kind: "failed", message: body?.message ?? "Something went wrong on the way." });
    } catch {
      setStatus({
        kind: "failed",
        message: "The connection failed before your message reached the site.",
      });
    }
  };

  /* ── Results ───────────────────────────────────────────────────────── */

  if (status.kind === "sent") {
    return (
      <Result ref={resultRef} tone="live" label="Sent" title={copy.results.sentTitle}>
        <Text tone="muted">{copy.results.sentBody(status.email)}</Text>
        <Button
          variant="secondary"
          plain
          onClick={() => {
            setValues({ ...EMPTY });
            setStatus({ kind: "idle" });
            startedAt.current = Date.now();
          }}
        >
          {copy.results.sendAnother}
        </Button>
      </Result>
    );
  }

  if (status.kind === "mailto") {
    return (
      <Result ref={resultRef} tone="info" label="Not sent yet" title={copy.results.mailtoTitle}>
        <Text tone="muted">{copy.results.mailtoBody}</Text>
        {status.truncated && (
          <Text size="body-s" tone="subtle">
            {copy.results.truncated}
          </Text>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={status.href}
            className="inline-flex min-h-11 items-center gap-3 bg-accent-value px-5 font-display text-body-s font-medium text-on-value transition-feedback is-hover:bg-accent-value-hover"
          >
            {copy.results.openMail}
            <span aria-hidden="true" className="size-2 bg-on-value" />
          </a>
          <CopyButton text={status.text} copied={copied} onCopied={() => setCopied(true)} />
          <button
            type="button"
            onClick={() => setStatus({ kind: "idle" })}
            className="min-h-11 text-body-s text-fg-muted underline decoration-border-strong underline-offset-4 is-hover:text-fg"
          >
            {copy.results.edit}
          </button>
        </div>
        {email && <p className="font-mono text-label text-fg-subtle">To: {email}</p>}
      </Result>
    );
  }

  /* ── Form ──────────────────────────────────────────────────────────── */

  const errorList = FIELD_ORDER.filter((key) => errors[key]);
  const field = (key: keyof ContactInput, label: string, input: ReactNode, hint?: string) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={id(key)} className="text-body-s font-medium text-fg">
        {label}
      </label>
      {input}
      {hint && (
        <p id={`${id(key)}-hint`} className="text-body-s text-fg-subtle">
          {hint}
        </p>
      )}
      {errors[key] && (
        <p id={`${id(key)}-error`} className="text-body-s text-status-danger">
          {errors[key]}
        </p>
      )}
    </div>
  );
  const attrs = (key: keyof ContactInput, autoComplete: string, hint?: boolean) => ({
    id: id(key),
    name: key,
    value: values[key] ?? "",
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      set(key, e.target.value),
    autoComplete,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": describedBy(key, hint),
    className: cn(control, errors[key] && "border-status-danger"),
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-8" aria-label="Contact form">
      {status.kind === "failed" && (
        <div
          ref={resultRef}
          tabIndex={-1}
          role="alert"
          className="flex flex-col gap-3 border border-status-danger p-4"
        >
          <StatusIndicator tone="danger" label="Not sent" />
          <p className="font-display text-heading-m text-fg">{copy.results.failedTitle}</p>
          <p className="text-body-s text-fg-muted">{status.message}</p>
          {email && (
            <a
              href={(() => {
                const check = validateContact(values);
                return check.ok ? buildMailto(email, check.data).href : `mailto:${email}`;
              })()}
              className="self-start text-body-s text-accent-signal underline underline-offset-4"
            >
              Email {email} instead
            </a>
          )}
        </div>
      )}

      {errorList.length > 0 && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="scroll-mt-28 border border-status-danger p-4"
        >
          <p className="text-body-s font-medium text-fg">
            {copy.form.errorsTitle(errorList.length)}
          </p>
          <ul role="list" className="mt-2 flex flex-col gap-1">
            {errorList.map((key) => (
              <li key={key}>
                <a
                  href={key === "type" ? `#${id("type")}-0` : `#${id(key)}`}
                  className="text-body-s text-accent-signal underline underline-offset-4"
                >
                  {errors[key]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={errors.type ? `${id("type")}-error` : undefined}
        aria-invalid={errors.type ? true : undefined}
      >
        <legend className="mb-3 text-body-s font-medium text-fg">{copy.form.legend}</legend>
        <div
          className={cn(
            "flex flex-col border-t",
            errors.type ? "border-status-danger" : "border-border",
          )}
        >
          {OPPORTUNITIES.map((o, i) => {
            const checked = values.type === o.id;
            return (
              <label
                key={o.id}
                className={cn(
                  "flex min-h-11 cursor-pointer gap-3 border-b border-border px-3 py-4 transition-feedback has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus sm:gap-4",
                  checked ? "bg-surface-1" : "is-hover:bg-surface-1",
                )}
              >
                <input
                  type="radio"
                  id={`${id("type")}-${i}`}
                  name="type"
                  value={o.id}
                  checked={checked}
                  onChange={() => set("type", o.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1 size-3 shrink-0 border",
                    checked ? "border-fg bg-fg" : "border-border-control",
                  )}
                />
                <span className="flex flex-col gap-0.5">
                  <span className="font-display text-body font-medium text-fg">{o.label}</span>
                  <span className="text-body-s text-fg-muted">{o.description}</span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.type && (
          <p id={`${id("type")}-error`} className="text-body-s text-status-danger">
            {errors.type}
          </p>
        )}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        {field(
          "name",
          copy.form.name,
          <input type="text" {...attrs("name", "name")} maxLength={LIMITS.name.max} />,
        )}
        {field(
          "email",
          copy.form.email,
          <input
            type="email"
            inputMode="email"
            {...attrs("email", "email", true)}
            maxLength={LIMITS.email.max}
          />,
          copy.form.emailHint,
        )}
      </div>
      {field(
        "company",
        copy.form.company,
        <input type="text" {...attrs("company", "organization")} maxLength={LIMITS.company.max} />,
      )}
      {field(
        "message",
        copy.form.message,
        <textarea
          rows={6}
          {...attrs("message", "off", true)}
          maxLength={LIMITS.message.max}
          className={cn(control, "resize-y", errors.message && "border-status-danger")}
        />,
        `${copy.form.messageHint} ${(values.message ?? "").length}/${LIMITS.message.max.toLocaleString("en-GB")}`,
      )}
      {field(
        "timeline",
        copy.form.timeline,
        <select {...attrs("timeline", "off")}>
          <option value="">{copy.form.timelineNone}</option>
          {TIMELINES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>,
      )}

      {/* Honeypot: invisible to people and assistive technology, tempting to bots. */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor={id("website")}>{copy.form.honeypot}</label>
        <input
          ref={honeypot}
          id={id("website")}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      <div className="flex flex-col items-start gap-3">
        <Button type="submit" size="lg" disabled={status.kind === "submitting"}>
          {status.kind === "submitting" ? copy.form.sending : copy.form.submit[mode]}
        </Button>
        <p role="status" aria-live="polite" className="sr-only">
          {status.kind === "submitting" ? copy.form.sending : ""}
        </p>
      </div>
    </form>
  );
}

function Result({
  ref,
  tone,
  label,
  title,
  children,
}: {
  ref: React.Ref<HTMLDivElement>;
  tone: "live" | "info";
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className="flex flex-col items-start gap-5 border border-border-strong p-6"
    >
      <StatusIndicator tone={tone} variant="badge" label={label} />
      <p className="font-display text-heading-l text-fg">{title}</p>
      {children}
    </div>
  );
}

function CopyButton({
  text,
  copied,
  onCopied,
}: {
  text: string;
  copied: boolean;
  onCopied: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(onCopied, () => {});
      }}
      className="inline-flex min-h-11 items-center border border-fg px-5 text-body-s text-fg transition-feedback is-hover:bg-fg is-hover:text-bg"
    >
      {copied ? copy.results.copied : copy.results.copy}
    </button>
  );
}
