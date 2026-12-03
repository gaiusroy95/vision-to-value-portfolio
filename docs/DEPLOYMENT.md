# Deployment Guide

How to put the site online and keep it healthy. Content editing is in [USER_GUIDE.md](USER_GUIDE.md).

> **Status (2026-12-03):** the site has not been deployed yet, and the repository has no Git remote. Everything below is a procedure to follow, not a record of a deployment. The production build and the full test suite pass locally ([FINAL_RELEASE_REPORT.md](FINAL_RELEASE_REPORT.md)).

## 1. Requirements

| Item | Value |
|---|---|
| Runtime | Node.js **≥ 20.9**; **24** recommended (`.nvmrc`) |
| Package manager | npm (`package-lock.json`); install with `npm ci` |
| Build | `npm run build` (Next.js 16, App Router) |
| Start | `npm run start` (port 3000, or `-p <port>`) |
| Platform | Any host that runs Next.js with a Node server: Vercel, or your own server or container. A static export is **not** supported: the contact, assistant, Cortex and Lab API routes need a server |

## 2. Environment variables

Set these in the host's environment settings, **never in committed files**. All are optional: with none set, the site runs with AI in demo/local modes, no contact form and no indexing. Full descriptions are in [`.env.example`](../.env.example).

| Variable | When read | Production value |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | **Build** | Your canonical origin, e.g. `https://your-domain.com` (no trailing slash). Used for canonical URLs, sitemap, Open Graph and structured data |
| `NEXT_PUBLIC_ALLOW_INDEXING` | **Build** | `true` on the production deployment only. Anything else → `noindex` and `robots.txt` disallows all, so leave previews and staging unset |
| `CONTACT_EMAIL` | **Build and runtime** (must match) | Your public contact address. Prerendered pages contain it; after changing it, rebuild (the server warns at startup if build and runtime differ) |
| `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` | Runtime | Email delivery ([USER_GUIDE §7](USER_GUIDE.md#7-configure-email-delivery-contact-form)) |
| `CONTACT_RATE_LIMIT`, `CONTACT_DAILY_LIMIT` | Runtime | Defaults 3 / 50 |
| `ANTHROPIC_API_KEY` | Runtime | Optional AI ([USER_GUIDE §8](USER_GUIDE.md#8-configure-optional-ai)); set a spending limit in the provider console |
| `CORTEX_*`, `ASSISTANT_*` | Runtime | Optional tuning; defaults are safe |

Invalid values stop the server at startup with a readable message (`src/config/env.ts`, `src/config/env.server.ts`), so a typo fails loudly instead of silently.

## 3. Deploy on Vercel (simplest)

1. Push the repository to GitHub (CI then runs on every push and pull request; see README → Continuous integration).
2. In Vercel: **Add New → Project → import the repository.** The framework (Next.js), build command and output are detected; keep the defaults. Set the Node.js version to 24 under Settings → General if it isn't already.
3. **Environment variables:** add the production values from section 2 to the *Production* environment only. Keep `NEXT_PUBLIC_ALLOW_INDEXING` unset for *Preview*, so preview URLs are never indexed.
4. **Domain:** add your domain under Settings → Domains, set `NEXT_PUBLIC_SITE_URL` to it, and redeploy (it's a build-time value).
5. Run the post-deploy checks (section 5).

Vercel notes:
- Image resizing uses Vercel's Image Optimization (covered by the free tier for a site this size; check your plan's limits).
- Serverless functions don't share memory, so the per-visitor rate limits apply per function instance: they still bound abuse, but less tightly than on one server. The provider spending limit remains the hard ceiling for AI cost. For strict global limits, add a shared store (for example Upstash Redis) to `src/features/cortex/server/rate-limit.ts`.

## 4. Deploy on your own server

```bash
# On the server (Node 24, behind HTTPS)
git clone <your-repo> portfolio && cd portfolio
npm ci
# Production variables, e.g. in /etc/portfolio.env, loaded by your process manager
set -a; . /etc/portfolio.env; set +a
npm run build
npm run start -- -p 3000
```

- Run it under a process manager (systemd, PM2 or a container) so it restarts on failure and on boot.
- Put a reverse proxy (Caddy, nginx) in front for HTTPS; the site sends HSTS, so serve it over HTTPS only.
- `next start` serves optimised images itself; nothing extra is needed.
- One process means the in-memory rate limits are exact. If you run several instances behind a load balancer, the same caveat as Vercel applies.
- To update: `git pull && npm ci && npm run build`, then restart the process.

**Health check:** `GET /api/lab/ping` returns `200` with a small JSON body (no external dependencies). Point uptime monitoring at it and at `/`.

## 5. Post-deploy checks

Run these on the real domain after every first deploy and after configuration changes:

- [ ] `/` loads over HTTPS; the browser shows no console errors.
- [ ] `https://your-domain.com/robots.txt` allows crawling and links the sitemap (production only).
- [ ] `/sitemap.xml` lists 22 URLs on your domain (no `localhost`).
- [ ] Share preview: paste a page URL into a social post composer or a validator. The card shows "From vision. To real value." (or the case-study card on `/work/<slug>`).
- [ ] Response headers include `Content-Security-Policy`, `X-Frame-Options: DENY`, `Strict-Transport-Security` and no `X-Powered-By`.
- [ ] `/contact` shows the mode you configured. With delivery on, send a test message and confirm it arrives.
- [ ] With an AI key: `/lab/cortex` shows **LIVE AI**, and one test question answers. Without: **SIMULATION**.
- [ ] `/does-not-exist` shows the 404 page with status 404.
- [ ] Optional: submit the sitemap in Google Search Console; run Lighthouse on `/` (local results are in [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)).

## 6. Security configuration

Configured in code, so it applies on every host:

- Security headers and the Content-Security-Policy are in `next.config.ts`. The CSP allows only this origin. If you add analytics, fonts or embeds from another domain, add that origin to the matching directive, or they will be blocked.
- API keys are read only on the server (`src/config/env.server.ts`, guarded by `server-only`). Nothing in `NEXT_PUBLIC_*` is secret.
- Abuse limits are built into the API routes: same-origin checks, body-size limits, validation, per-visitor and daily caps.
- Details and remaining limitations: [QA_REPORT.md §3 and §5](QA_REPORT.md).

## 7. Maintenance

| Task | How |
|---|---|
| Update content | Edit `src/content/*` (USER_GUIDE), run `npm run verify`, push. The host rebuilds |
| Dependencies | Monthly: `npm outdated`, `npm audit`. Update on a branch; CI must pass (`npm run verify && npm run test:e2e` locally) |
| Rotate a key | Create a new key with the provider, update the host variable, redeploy, then revoke the old key |
| Roll back | Vercel: promote the previous deployment. Own server: `git checkout <previous-tag> && npm ci && npm run build` and restart |
| Monitoring | Uptime check on `/api/lab/ping`. AI and email providers have their own usage dashboards; watch spend there. There is no error-tracking service configured; client errors go to the browser console only (`src/app/error.tsx` is the place to add one) |
