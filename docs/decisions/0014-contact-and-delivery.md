# 0014 — Contact page, delivery and spam controls

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Requested as "Phase 15: Contact"

## Context

The request: a `/contact` page and a strong closing contact section on the homepage. The primary message is the owner's: **"Have a vision? Let's turn it into value."**

**Contact options:**
- full-time remote opportunities;
- long-term technical collaboration;
- freelance projects;
- startup product development;
- AI and business automation.

**Fields:** name, email, company (optional), opportunity type, project or job description, timeline (optional).

**Rules:**
- Accessible form with server-side validation.
- Send real email only when provider credentials exist. Otherwise offer a transparent alternative, such as a mailto link.
- Never show a fake successful submission.
- Spam protection, safe input handling and abuse limits.
- Never expose secrets or unnecessary personal data.
- Show GitHub, LinkedIn, email and OnlineJobs.ph links only when valid; availability is configurable.

SITE_ARCHITECTURE §2.8 originally specified different enquiry types, a budget field and Zod validation. This record replaces that specification.

## Options

1. **Server action with Zod.** Rejected: the form needs a shared validator on both client and server, and Zod in a client bundle has already pushed pages over budget (ADR 0008).
2. **Third-party form service.** Rejected: it adds a processor of visitors' personal data and an external dependency, and it hides delivery failures.
3. **Route handler + hand-written validator + Resend over `fetch`, with a mailto fallback.** Chosen.

## Decision

1. **Three modes, decided at request time by configuration** (`ContactPanel`, `await connection()`):

   | Mode | Requires | Behaviour |
   |---|---|---|
   | `deliver` | `RESEND_API_KEY`, `CONTACT_EMAIL`, `CONTACT_FROM_EMAIL` | POST `/api/contact` → Resend. "Message sent" only on `{ ok: true }`. |
   | `mailto` | `CONTACT_EMAIL` only | Validates in the browser, then offers "Open in your email app" (prefilled, shortened if over 1,800 characters) plus "Copy message". It states that nothing has been sent. |
   | `none` | nothing | Hides the form and says so; shows professional links if any are valid. |

2. **One validator** (`src/features/contact/engine/contact.ts`) runs in the browser for instant feedback and again on the server as the authority.
   - Normalises text (NFKC) and strips control and zero-width characters.
   - Single-line fields can't contain line breaks (no header injection).
   - Length limits on every field; at most 3 links in the message; no URLs in the name.
   - The HTML email escapes every value; the subject is bounded to 150 characters.

3. **Route checks, cheapest first:** delivery configured (503) → same origin (403) → body ≤ 16 KB (413) → JSON object (400) → honeypot `website` and time trap of 3 s to 24 h (400, generic message) → validation (400 with field errors) → per-visitor limit of 3 per 10 minutes (429 + `Retry-After`) and a daily cap of 50 (503) → delivery (502 on any provider error, timeout or network failure).

4. **No storage, no leakage.**
   - Nothing is persisted, and logs contain status codes only.
   - Responses never include the API key, the inbox address or provider details.
   - The visitor's address is used only as `reply_to`.
   - An idempotency key (a SHA-256 of the content) prevents duplicate sends on retry.

5. **Links and availability.** Links come from `resolveProfessionalLinks()`, which filters invalid and placeholder URLs; OnlineJobs.ph is a new `ProfilePlatform`. Availability and response time appear only from verified profile fields. The email address appears only from `CONTACT_EMAIL`.

6. **One closing call to action per page.**
   - The homepage ends with `ContactSection`: the statement, the five opportunities as rows linking to `/contact?type=<id>`, the primary CTA and availability.
   - The footer's closing statement is hidden on `/` and `/contact` (`HideOnPaths`).
   - Expertise links (`?intent=<objective>`) preselect a matching opportunity type.
   - The transformation headline (Idea → Outcome) is used once: as the `/contact` h1.

7. **Visual language.**
   - Opportunity types are a bordered radio list, not cards.
   - Errors use `status-danger` with text, an error summary that receives focus, and `aria-invalid`/`aria-describedby` on each field.
   - The only lime elements are the submit button and the "Open in your email app" action.

## Consequences

- The owner turns on email delivery by setting three environment variables. Until then, the site never pretends to send.
- The rate limiter is in memory, per instance. That is adequate for a portfolio; a multi-instance deployment would need a shared store.
- Contact is a live route and enters the sitemap.
- e2e tests run a second production server (port 3211) without credentials to cover the mailto mode. The main server uses fake credentials, and every test mocks `/api/contact`.
