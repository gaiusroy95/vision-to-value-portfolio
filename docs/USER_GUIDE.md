# User Guide: maintaining your portfolio

This guide is for you, the site owner. It explains how to change what the site says about you and your work, and how to switch on the optional features. Deployment is covered in [DEPLOYMENT.md](DEPLOYMENT.md).

Every change below is a small edit to one file, followed by a rebuild (`npm run build`) or a redeploy. Run `npm run verify` before publishing; it catches typos in the data files.

---

## 1. How content works: draft or verified

Every personal fact lives in [`src/content/profile.ts`](../src/content/profile.ts), wrapped in one of two functions:

| Wrapper | Development (`npm run dev`) | Production (the live site) |
|---|---|---|
| `draft(value)` | Shown with a dashed **DRAFT** marker | **Never shown** |
| `verified(value)` | Shown | Shown |
| Empty value (`null`, `""`, `[]`) | Not shown | Not shown |

So you can type a value as `draft(...)`, check how it looks locally, and switch it to `verified(...)` once it's accurate. Nothing you leave as a draft can leak onto the live site, and sections with no verified content are hidden rather than showing a placeholder.

**See what's still missing:** run `npm run dev` and open <http://localhost:3000/dev/drafts>. It lists every draft field. (All `/dev` pages return 404 in production.)

> Never add anything that isn't true: no invented employers, clients, testimonials, years, awards or metrics. The site is built so that missing information simply disappears.

---

## 2. Update your personal information

Open `src/content/profile.ts` and change the fields you want to publish. Examples:

```ts
fullName: verified("Your Name"),
shortBio: verified("I build web products and AI features for small teams."),
longBio: verified("First paragraph…\n\nSecond paragraph…"),   // blank line = new paragraph
yearsOfExperience: verified(6),
location: verified("Lisbon, Portugal"),
timezone: verified("Europe/Lisbon"),
languages: verified(["English", "Portuguese"]),
careerDirection: verified("Long-term product work on AI-assisted tools."),
collaboration: verified(["Weekly written updates", "Async-first, overlapping hours with EU and US East"]),
engagementTypes: verified(["full-time", "contract"]),   // freelance | contract | full-time | partnership
responseTime: verified("two business days"),
```

| Field | Appears on |
|---|---|
| `fullName` | About page heading |
| `shortBio` | Homepage introduction; the portfolio assistant can quote it |
| `longBio` | About page introduction |
| `yearsOfExperience`, `location`, `timezone`, `languages` | About page facts row |
| `careerDirection`, `collaboration` | About page sections |
| `engagementTypes`, `responseTime` | About page availability; `responseTime` also on `/contact` |

The brand name, identity line ("Software, AI & Digital Product Engineer") and philosophy are already verified.

### Professional links (GitHub, LinkedIn, OnlineJobs.ph…)

```ts
links: [
  verified({ platform: "github", label: "GitHub", href: "https://github.com/your-handle" }),
  verified({ platform: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/your-handle" }),
  verified({ platform: "onlinejobs", label: "OnlineJobs.ph", href: "https://www.onlinejobs.ph/jobseekers/info/123456" }),
],
```

Platforms: `github`, `gitlab`, `linkedin`, `x`, `bluesky`, `mastodon`, `stackoverflow`, `upwork`, `onlinejobs`, `website`, `other`. A link appears in the footer, the mobile menu and on `/contact` only if it is a real `https://` URL. Anything that looks like a placeholder (`<handle>`, `your-name`, `example.com`) is hidden automatically, so a forgotten edit can't go live.

### Résumé and photo

1. Put the file in `public/`, e.g. `public/resume.pdf` or `public/portrait.jpg`.
2. Set the field:

   ```ts
   cvFile: verified("/resume.pdf"),
   portrait: verified({ src: "/portrait.jpg", alt: "Your Name at their desk", width: 1200, height: 1500 }),
   ```

The download button and the photo appear only when the field is verified **and** the file exists. Use an authentic photograph only.

---

## 3. Add genuine employment records

In `src/content/profile.ts`, add one `verified(...)` entry per role to `experience`. Order doesn't matter; the timeline sorts newest first.

```ts
experience: [
  verified({
    organization: "Company name",
    role: "Senior Software Engineer",
    start: "2022-03",            // yyyy-mm
    end: "2024-06",              // omit for your current role
    kind: "employment",          // employment | freelance | contract | founder | internship | volunteer
    location: "Remote",
    summary: "One or two sentences about the work, in your words.",
    highlights: ["Shipped …", "Led …"],          // optional, 2–3 concrete items
    href: "https://company.example",            // optional, must be https
  }),
],
education: [
  verified({ institution: "University name", qualification: "BSc Computer Science", year: 2018 }),
],
```

The experience and education sections on `/about` appear only once at least one verified entry exists. Before that, they are hidden.

---

## 4. Update availability

```ts
availability: verified({ status: "open", asOf: "2027-01-15", note: "From February, remote" }),
// status: "open" | "limited" | "unavailable"
```

The indicator then appears in the header (wide screens), the mobile menu, the footer, `/about`, `/contact` and the homepage's closing section. `asOf` is shown as "Updated Jan 2027". Update it whenever your situation changes. Set it back to `draft(null)` to hide it everywhere.

---

## 5. Add or edit portfolio projects

Projects live in [`src/content/projects.ts`](../src/content/projects.ts), one typed record each (the editor will autocomplete the fields). The key fields:

| Field | Meaning |
|---|---|
| `slug` | URL: `/work/<slug>`. Lowercase, hyphenated. Never change it once published, because links break |
| `kind` | `demonstration`, `commercial` or `open-source`. Always shown on the page |
| `status` | `planned`, `in-progress` or `completed`. Only **completed** work appears in the gallery |
| `publication` | `draft` (development only) or `verified` (public) |
| `categories` | `ai`, `automation`, `saas`, `ecommerce`, `mobile`, `infrastructure`, `interactive` (gallery filters) |
| `objectives` | Which `/expertise` outcomes it proves: `build-my-product`, `make-it-intelligent`, `automate-my-business`, `grow-my-store`, `improve-my-software`, `scale-my-systems` |
| `order` | Position in the gallery (0 first) |
| `client` | `null` for your own work, or `{ name, confidential }`. Only with the client's permission |
| `problem`, `solution`, `architecture`, `decisions`, `challenges`, `lessons`, `limitations` | The case-study sections |
| `results` | Outcomes. **Every result needs a `source`** (how and when it was measured); the build fails without one |
| `links` | `repo`, `live`, `demo` (real `https://` URLs) and `lab` (an internal `/lab/...` path) |
| `media` | `cover` screenshot and optional `gallery` images (section 6) |

**To add a project:** copy an existing record, change everything, start with `publication: "draft"`, check it at `http://localhost:3000/work/<slug>` in development, then switch to `"verified"`. It joins the gallery, the homepage selection (top three by `order`), the sitemap, the portfolio assistant's knowledge and the matching `/expertise` sections automatically.

**Results must stay true.** If you change a demo, re-run the relevant tests or measurements and update the `metric`, `source` and date. The current figures were re-verified on 2026-12-03 (see [QA_REPORT.md](QA_REPORT.md)).

---

## 6. Replace screenshots

Each project's cover is a real screenshot in `public/work/<slug>/`.

**Automatic (the built-in demos):**

```bash
npm run build:e2e && npm run start                 # terminal 1 (http://localhost:3000); build:e2e keeps demos in demo mode even if .env has keys
npm run capture:covers                             # terminal 2: all demo covers
npm run capture:covers -- http://localhost:3000 orbit cortex   # only some
```

This writes `public/work/<slug>/cover.png` from the running demos, in an honest state (demo mode, sample data), and prints each image's size. It uses your installed Google Chrome. Then, in `src/content/projects.ts`, update that project's `media.cover`:

```ts
media: {
  cover: {
    kind: "image",
    src: "/work/orbit/cover.png",
    alt: "What the screenshot shows, e.g. The Orbit dashboard: pipeline, forecast, win rate…",
    caption: "Sample data, captured from the running demonstration.",
    width: 1354,
    height: 846,
    // fit: "contain",   // only for phone-shaped images (Finora)
  },
  gallery: [],
},
```

Delete the old `cover.webp` if you no longer reference it.

**Manual (any project):** save a PNG, JPEG or WebP of about 1600×1000 px (16:10) to `public/work/<slug>/`, then set `src`, `width`, `height`, `alt` and `caption` as above. Images are resized and converted automatically by `next/image`. Write `alt` text that says what the screenshot demonstrates, and a caption that says whether the data is real, sample or simulated.

---

## 7. Configure email delivery (contact form)

The contact form has three modes, chosen automatically from your settings:

| You set | What visitors get |
|---|---|
| Nothing | No form; an honest "isn't set up yet" message, plus your links if any are verified |
| `CONTACT_EMAIL` only | The form prepares the message for the visitor's own email app ("nothing has been sent yet") |
| `CONTACT_EMAIL` + `RESEND_API_KEY` + `CONTACT_FROM_EMAIL` | The form emails you; "Message sent" appears only after the provider accepts it |

To enable real delivery with [Resend](https://resend.com):

1. Create a Resend account and **verify a sending domain** you own (DNS records in Resend's dashboard).
2. Create an API key with sending access.
3. Set these environment variables in your host (section 9 / [DEPLOYMENT.md](DEPLOYMENT.md)), or in `.env.local` locally:

   ```bash
   CONTACT_EMAIL=you@your-domain.com            # your inbox; also shown publicly on the site
   CONTACT_FROM_EMAIL="Portfolio <hello@your-domain.com>"   # on the verified domain
   RESEND_API_KEY=re_...
   ```

4. **Rebuild and redeploy.** `CONTACT_EMAIL` is built into prerendered pages, so it must have the same value at build time and runtime; the server logs a warning if they differ.
5. Send yourself a test message from `/contact` and check that it arrives. Replies go to the visitor's address (`reply_to`).

Built-in protection: a honeypot field, minimum fill time, link limit, a size limit, 3 messages per visitor per 10 minutes and 50 per day site-wide (adjustable: `CONTACT_RATE_LIMIT`, `CONTACT_DAILY_LIMIT`). Nothing is stored on the site.

---

## 8. Configure optional AI

Without a key, everything still works: Cortex runs as a labelled **simulation**, and the portfolio assistant answers with **local search** over the site's own content. With a key:

- **Cortex** (`/lab/cortex`) gets a **Live AI** mode that streams answers grounded in the retrieved passages.
- **The assistant** gets an AI mode that writes answers from the same verified content (it never invents facts; personal questions are still answered by rule).

1. Create an API key in the [Anthropic Console](https://console.anthropic.com) and **set a monthly spending limit there**. That's your hard cost ceiling.
2. Set `ANTHROPIC_API_KEY=sk-ant-...` in your host's environment and redeploy.
3. Optional tuning (defaults shown in `.env.example`):

   | Variable | Default | Purpose |
   |---|---|---|
   | `CORTEX_MODEL` / `ASSISTANT_MODEL` | `claude-opus-5-5` / `claude-haiku-5-5` | Model ids |
   | `CORTEX_EFFORT` / `ASSISTANT_EFFORT` | `low` | Reasoning effort |
   | `CORTEX_MAX_TOKENS` / `ASSISTANT_MAX_TOKENS` | 2048 / 1024 | Output cap per answer |
   | `CORTEX_RATE_LIMIT` / `ASSISTANT_RATE_LIMIT` | 8 | Requests per visitor per 10 minutes |
   | `CORTEX_DAILY_LIMIT` / `ASSISTANT_DAILY_LIMIT` | 200 / 300 | Requests per day, all visitors |
   | `ASSISTANT_AI` | `on` | `off` keeps the assistant in local mode even with a key |

4. Check `/lab/cortex`: the status badge reads **LIVE AI** and the "Live AI" mode is selectable.

Keys are read only on the server and never reach the browser (verified in [QA_REPORT.md](QA_REPORT.md)). Never put a key in a file that is committed.

---

## 9. Deploy and maintain

Step-by-step deployment, environment variables, domains and monitoring are in **[DEPLOYMENT.md](DEPLOYMENT.md)**. Routine maintenance:

| When | Do |
|---|---|
| Your situation changes | Update `availability` (section 4) and redeploy |
| You finish real work you can show | Add a project (section 5) or an experience entry (section 3) |
| A demo changes | Re-capture its cover (section 6); re-check its results and dates |
| Monthly | `npm outdated` and `npm audit`; update dependencies on a branch, then `npm run verify && npm run test:e2e` |
| Before every deploy | `npm run verify` (CI runs the full suite on GitHub once the repository is pushed) |

---

## 10. Your checklist

Waiting on you (nothing here is filled in for you):

- [ ] Personal facts in `src/content/profile.ts`: name, bio, location, languages… (section 2)
- [ ] Employment and education entries, if you want them shown (section 3)
- [ ] Professional links: GitHub, LinkedIn, OnlineJobs.ph (section 2)
- [ ] Availability (section 4)
- [ ] Optional résumé PDF and authentic photo (section 2)
- [ ] `CONTACT_EMAIL`, and optionally Resend delivery (section 7)
- [ ] Optional `ANTHROPIC_API_KEY` with a spending limit (section 8)
- [ ] Production URL, indexing and deployment (DEPLOYMENT.md)
