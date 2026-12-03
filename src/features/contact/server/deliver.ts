import "server-only";

import { serverEnv } from "@/config/env.server";

import { type ContactData, htmlFor, plainTextFor, subjectFor } from "../engine/contact";

/**
 * Email delivery through Resend's HTTP API (ADR 0014). No SDK: one fetch.
 * Success means the provider accepted the message; anything else is a
 * failure the visitor is told about. Provider error details are logged
 * by status only and never returned to the browser.
 */

export type Delivery =
  { ok: true; id: string } | { ok: false; reason: "timeout" | "rejected" | "network" };

const ENDPOINT = "https://api.resend.com/emails";
const TIMEOUT_MS = 10_000;

/** Same message, same key: a double-click or retry can't send twice. */
async function idempotencyKey(data: ContactData): Promise<string> {
  const bytes = new TextEncoder().encode(`${data.email}|${data.type}|${data.message}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return `contact-${Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export async function deliver(data: ContactData): Promise<Delivery> {
  const { resendApiKey, contactEmail } = serverEnv;
  const from = serverEnv.contact.from;
  if (!resendApiKey || !contactEmail || !from) return { ok: false, reason: "rejected" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        authorization: `Bearer ${resendApiKey}`,
        "content-type": "application/json",
        "idempotency-key": await idempotencyKey(data),
      },
      body: JSON.stringify({
        from,
        to: [contactEmail],
        reply_to: data.email,
        subject: subjectFor(data),
        text: plainTextFor(data),
        html: htmlFor(data),
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error("contact delivery rejected", response.status);
      return { ok: false, reason: "rejected" };
    }
    const body = (await response.json().catch(() => ({}))) as { id?: unknown };
    return { ok: true, id: typeof body.id === "string" ? body.id : "accepted" };
  } catch (error) {
    if (controller.signal.aborted) {
      console.error("contact delivery timed out");
      return { ok: false, reason: "timeout" };
    }
    console.error("contact delivery failed", (error as Error)?.name);
    return { ok: false, reason: "network" };
  } finally {
    clearTimeout(timer);
  }
}
