# Deployment Guide (Vercel)

How to put the site online with Vercel and GitHub, and keep it healthy. Content editing is covered in [USER_GUIDE.md](USER_GUIDE.md).

> **Status (2026-12-03):** **not deployed.** The repository has no Git remote yet, and no Vercel project exists. This guide is the procedure to follow; it does not record a deployment. What *was* verified locally: the production build, a simulated Vercel preview build and production build (§9), and the full test suite.

---

## 1. What Vercel needs (and doesn't)

| Item | Setting | Why |
|---|---|---|
| Framework | **Next.js**, detected automatically | Next.js 16 App Router: static pages, partial prerendering, route handlers |
| Build command / output | **Defaults** (`next build`, `.next`) | Nothing custom |
| Install command | Default (Vercel detects npm from the committed `package-lock.json`) | |
| Node.js version | **24.x**, from `package.json` → `"engines": { "node": ">=20.9.0 <25" }` | Vercel lets `engines` override the dashboard setting and picks the newest version in the range. Without the upper bound it would pick Node 26, which this project hasn't been tested on. Check the build log (§4.5) |
| `vercel.json` | **None** | Not needed: headers and redirects are in `next.config.ts`, the default function duration (300 s) covers every route (the longest provider timeout is 30 s), and no rewrites, crons or regions are required |
| Paid services | **None required** | With no environment variables at all, the site runs: AI features in demo/local mode, the contact page explaining it isn't set up, and search indexing off |

What runs where:

- **Static, served from the CDN:** all content pages, case studies, Lab pages, `sitemap.xml`, `robots.txt`, social cards and screenshots (`public/`).
- **Functions (Node.js), on demand:** `/api/contact`, `/api/assistant`, `/api/cortex`, the `/api/lab/*` demo endpoints, the request-time part of `/contact`, and image resizing (`next/image`).

## 2. Environment variables

Set them in **Vercel → Project → Settings → Environment Variables**, choosing the environments (Production, Preview, Development) for each. **Never commit them:** `.env` and `.env.*` are git-ignored, except `.env.example`. Mark keys as **Sensitive** when adding them.

| Variable | Production | Preview | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your domain, e.g. `https://your-domain.com` | *leave unset* | If unset on Vercel, production falls back to the project's production domain and previews to their own deployment URL (`src/config/env.ts`). Set it once you have a custom domain |
| `NEXT_PUBLIC_ALLOW_INDEXING` | `true` | *leave unset* | Previews are never indexable, even if this is set for them by mistake (only the production environment can be indexed) |
| `CONTACT_EMAIL` | Your inbox (shown publicly on the site) | optional | Without it, `/contact` shows no form |
| `RESEND_API_KEY` | optional (Sensitive) | **leave unset** | Real email delivery; needs the next variable too |
| `CONTACT_FROM_EMAIL` | e.g. `Portfolio <hello@your-domain.com>` | leave unset | A sender on a domain verified with Resend |
| `ANTHROPIC_API_KEY` | optional (Sensitive) | **leave unset** | Live AI for Cortex and the assistant. Set a spending limit in the Anthropic Console first |
| `CORTEX_*`, `ASSISTANT_*`, `CONTACT_RATE_LIMIT`, `CONTACT_DAILY_LIMIT` | optional | optional | Tuning; safe defaults in `.env.example` |

**Rules that matter:**

- **Any change to a variable needs a new deployment** (Deployments → ⋮ → Redeploy). Some values are rendered into prerendered pages at build time (`NEXT_PUBLIC_*`, `CONTACT_EMAIL`, and whether AI is available), so the build and the running functions must see the same values. Vercel guarantees that within one deployment.
- **Keep paid keys out of Preview.** Every branch and pull request gets a preview deployment; with keys there, previews could send real email or spend AI credit.
- **The first deployment of a new project is always a production deployment.** Vercel builds it with the *Production* variables, so add those before the first deploy (or redeploy afterwards).
- Invalid values (a malformed URL, a bad number) stop the build or the function with a readable error, rather than failing silently.

## 3. Before you start

1. **Run the checks locally:**

   ```bash
   npm ci
   npm run verify        # format, lint, tokens, typecheck, unit tests, production build
   npm run build:e2e     # production build with test configuration (ignores keys in .env)
   npm run test:e2e
   ```

2. **Push the repository to GitHub** (a private repository is fine):

   ```bash
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```

   CI (`.github/workflows/ci.yml`) then runs on every push and pull request. Check the **Actions** tab: the first green run is the first real proof that the pipeline works on GitHub.

3. Have ready, if you're using them: your contact address, a Resend key and verified sender domain, an Anthropic key with a spending limit, and your custom domain.

## 4. Deploy with the Vercel dashboard

### 4.1 Import the repository

1. Sign in at vercel.com and choose **Add New… → Project**.
2. Under **Import Git Repository**, connect GitHub if asked, and grant Vercel access to this repository only. Select it and click **Import**.
3. On the configure screen:
   - **Framework Preset:** Next.js (detected).
   - **Root Directory:** `./` (the repository root).
   - **Build and Output Settings:** leave the defaults.

### 4.2 Configure environment variables

Still on the configure screen (or later under Settings → Environment Variables), add the **Production** values from §2. The minimum for a useful first deploy:

```
CONTACT_EMAIL                = you@your-domain.com          (Production)
NEXT_PUBLIC_ALLOW_INDEXING   = true                         (Production)
```

Leave `NEXT_PUBLIC_SITE_URL` unset until your custom domain is connected (§4.6); until then the production domain Vercel assigns is used automatically. Add `RESEND_API_KEY` + `CONTACT_FROM_EMAIL` and `ANTHROPIC_API_KEY` now or later, Production only.

### 4.3 First (production) deployment

Click **Deploy**. Because this is the project's first deployment, it is a **production** deployment. When it finishes, Vercel shows the deployment URL and the project's production domain. Use what Vercel displays; nothing in this repository predicts it.

### 4.4 Check the deployment

Open the production URL and run the checks in §6. If something fails, see §8.

### 4.5 Confirm the Node.js version

Open the deployment → **Build Logs** and check the Node.js version line. It should be 24.x. If it isn't, check that `package.json` still has `"engines": { "node": ">=20.9.0 <25" }`.

### 4.6 Custom domain

1. **Project → Settings → Domains → Add** your domain (for example `your-domain.com`; Vercel suggests adding `www` and redirecting one to the other; pick one as primary).
2. At your DNS provider, create the records Vercel shows (typically an `A` record for the apex domain and a `CNAME` for `www`). Wait until Vercel marks the domain **Valid**; HTTPS certificates are issued automatically.
3. Set `NEXT_PUBLIC_SITE_URL=https://your-domain.com` (Production; the primary domain, no trailing slash) and **redeploy** so canonical URLs, the sitemap, social cards and structured data use it.
4. If you use Resend, verify the same domain there for `CONTACT_FROM_EMAIL`.

## 5. Preview deployments

- With the GitHub integration, Vercel creates a **preview deployment** for every push to a branch other than `main` and for every pull request. Each gets its own URL, posted on the pull request.
- Previews use **Preview** variables only. With the recommended settings they run with no keys (demo AI, no email delivery) and are **not indexable** (`robots.txt` disallows everything and pages carry `noindex`), whatever `NEXT_PUBLIC_ALLOW_INDEXING` says.
- Their canonical and share-card URLs point at the preview's own URL, so link previews work while reviewing.
- Vercel's **Deployment Protection** settings control who can open previews; restricting them to your team keeps unfinished work private.

Recommended flow: open a pull request → CI runs → check the preview → merge to `main` → production deploys automatically.

## 6. Post-deploy checks

On the production domain, after the first deploy and after any configuration change:

- [ ] `/` loads over HTTPS with no browser console errors.
- [ ] `/robots.txt` shows `Allow: /` and `Sitemap: https://<your domain>/sitemap.xml`.
- [ ] `/sitemap.xml` lists 22 URLs, all on your domain.
- [ ] View the page source of `/work/cortex`: `<link rel="canonical">` and `og:image` use your domain, and robots is `index, follow`.
- [ ] Share preview: paste a page URL into a social post composer or a card validator. The card reads "From vision. To real value." (or the project card on `/work/<slug>`).
- [ ] Response headers (DevTools → Network → the document) include `content-security-policy`, `x-frame-options: DENY` and `strict-transport-security`, and no `x-powered-by`.
- [ ] `/contact` shows the mode you configured. With delivery on, send yourself a test message.
- [ ] With an AI key: `/lab/cortex` shows **LIVE AI**; ask one question. Without: **SIMULATION**.
- [ ] `/does-not-exist` returns the 404 page.
- [ ] A preview deployment's `/robots.txt` shows `Disallow: /`.
- [ ] Optional: add the domain in Google Search Console and submit `/sitemap.xml`; set an uptime monitor on `/api/lab/ping` (returns `{"ok":true}`).

## 7. Updating the application

| Change | What to do |
|---|---|
| Content or code | Edit, run `npm run verify`, push to a branch, open a pull request, check CI and the preview, merge. `main` deploys to production automatically |
| Small direct fix | Push to `main`. CI runs, and Vercel deploys production in parallel, so CI does not gate a direct push. To make CI a gate, protect `main` in **GitHub** (Settings → Branches → require the CI status check and pull requests) |
| Environment variable | Change it in Settings → Environment Variables, then **Redeploy** the latest production deployment |
| Dependencies | Monthly: `npm outdated`, `npm audit`; update on a branch; CI must pass |
| Rotate a key | Create a new key at the provider → update the variable → redeploy → revoke the old key |

## 8. Rolling back a failed deployment

Use **Instant Rollback** (Vercel moves your domains back to an earlier deployment without rebuilding):

1. **Project → Overview** → the **Production Deployment** panel → **Instant Rollback** (or **Deployments** → filter by `main` → ⋮ on a deployment → **Instant Rollback**).
2. Choose the deployment to restore → **Continue** → check the summary → **Confirm Rollback**.

Know before you need it:

- On the **Hobby** plan you can roll back only to the **previous** production deployment; Pro and Enterprise can choose any eligible earlier production deployment.
- A rollback **doesn't change environment variables**. If a variable change caused the failure, fix the variable too.
- After a rollback, Vercel **stops automatically assigning new production deployments** to your domains until you undo it (the **Manage** button on the rollback notice, or by promoting a deployment). Fix the problem, deploy, then promote the fixed deployment.
- Then fix forward: reproduce locally (`npm run verify`, `npm run build:e2e && npm run test:e2e`), push the fix through a pull request, and promote it.

## 9. What was verified locally (2026-12-03)

All on Windows with Node 24, against production builds:

| Check | Result |
|---|---|
| `npm run build` (plain production build) | Passed |
| Simulated **preview** (`VERCEL_ENV=preview`, `VERCEL_URL=<placeholder>.vercel.app`, indexing flag wrongly `true`) | `robots.txt` `Disallow: /`; pages `noindex, nofollow`; canonical, `og:image` and sitemap on the preview URL |
| Simulated **production** (`VERCEL_ENV=production`, production domain set, no `NEXT_PUBLIC_SITE_URL`) | `robots.txt` allows crawling and links the sitemap; pages `index, follow`; canonical, `og:image` and sitemap on the production domain |
| Social-card routes | Their serverless bundles include the files they read (`tokens.css`, fonts), checked in the build's trace files |
| Optional services off | Contact 503 `delivery_unavailable`, assistant AI 503 `ai_unavailable` (local search works), Cortex live 503 `live_unavailable`; all pages work |
| Lint, format, tokens, typecheck | Passed |
| Unit and integration tests | 292 / 292 passed |
| End-to-end (`npm run build:e2e`, then `CI=true npm run test:e2e`), twice | 261 passed, 1 skipped, 0 failed each time |

The simulations used placeholder hostnames. Real Vercel behaviour (Node version selection, system variables, image optimisation, function limits) is confirmed only by a real deployment (§4.4–4.5).

## 10. Known limitations on Vercel

- **Rate limits are in memory per function instance.** On Vercel, several instances may run at once, so the per-visitor and daily caps bound abuse less tightly than on one server. The provider spending limit remains the hard ceiling for AI cost. For strict global limits, add a shared store (for example Upstash Redis) to `src/features/cortex/server/rate-limit.ts`.
- **No error tracking or analytics** is configured. Vercel's dashboard shows function logs (Project → Logs). If you add an analytics or monitoring script from another domain, add that origin to the Content-Security-Policy in `next.config.ts`, or it will be blocked.
- **Image optimisation** uses Vercel's Image Optimization; the site's handful of screenshots should stay well within plan limits, but check your plan.
