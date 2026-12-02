# 0010 — The engineering laboratory: /lab, Pulse and three experiments

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 5, Lab (requested as "Phase 11: the interactive engineering laboratory")

## Context

The Lab needs a real index page that reads as a curated exhibition, not a project grid. It also needs:

- **Pulse**, an infrastructure-monitoring demonstration on synthetic telemetry;
- three focused experiments: an **API Explorer**, a **real-time event stream**, and **procedural geometry**.

Every exhibit explains what it demonstrates, how it works, the concepts involved and its limitations. Expensive demos load lazily, every experiment can be paused and reset without affecting the rest of the site, and bundles stay small.

Two existing rules are affected:

- CLAUDE.md: "the hero is the site's only choreographed animation; don't add other canvas/WebGL effects".
- DESIGN_SYSTEM.md: no decorative or looping animation.

## Decision

### 1. /lab as an exhibition

The page is a single numbered sequence of exhibits (01–09), each a full-width "wall label", grouped into **Products** (Cortex, FlowPilot, Maison, Orbit, Finora, Pulse) and **Experiments**.

- **Each label carries:** the exhibit number, name, honest status label (`LIVE`, `SIMULATION`, `SAMPLE DATA`, `LIVE AI`), what it demonstrates, the medium (the main technique), and links to the exhibit and its case study when one exists.
- **No card grid and no thumbnails.** The typography and the numbering carry it.
- **Single source.** Content comes only from `src/content/lab.ts`, which is now the source for each exhibit's index, status and explanation notes.
- **Route status.** `/lab` becomes a `live` route, and published experiments join the sitemap.

### 2. Explanation notes

Each published exhibit has `notes` in `lab.ts`: **What it demonstrates · How it works · Concepts · Limitations**. Pulse and the three experiments render them under the exhibit with a shared `ExperimentNotes` component. The five earlier products link to their case studies, which already cover this in depth.

### 3. Containment: the experiment shell

Every experiment renders inside `ExperimentShell`, which provides:

- **an error boundary**, so a crash shows a contained message with "Restart experiment" and never breaks the page;
- **a reset** that remounts the experiment with fresh state (a `key` change), with no state shared with the rest of the app;
- **pausing when not visible**: a `usePageActive` hook stops timers and animation frames when the tab is hidden or the experiment scrolls out of view;
- **explicit Pause/Resume and Reset controls** in every experiment;
- **lazy loading**: the stream and geometry renderers are `next/dynamic` imports with a static placeholder, so their code loads only on their own pages, after the page has rendered.

### 4. Canvas exception, scoped

The hero remains the only *choreographed, decorative* animation. Lab experiments may use Canvas 2D because the drawing **is** the content being demonstrated, under these rules:

- they are user-controlled and paused when not visible;
- **procedural geometry never auto-plays**: rotation is driven by dragging, keys or sliders, and an optional "Spin" toggle is off by default and disabled under reduced motion;
- **the event stream updates data, not decoration**: under reduced motion it redraws at most once per second;
- no WebGL and no 3D library; projection is about 40 lines of math, as in the hero.

CLAUDE.md is amended accordingly.

### 5. Pulse

A deterministic tick simulation (seeded randomness, one tick per simulated second) of six services with dependencies:

```
gateway → auth
gateway → orders → payments
               └→ database
gateway → search
```

- **Per tick:** each service has request rate, p50 and p95 latency, and error rate. Health is derived from thresholds (healthy, degraded, down), and a dependency's fault propagates to its callers.
- **Faults:** latency spike, error burst and outage, injected per service; resolve one or all.
- **Incidents** open after 3 consecutive unhealthy ticks and resolve after 5 healthy ones. The event log records injections, status changes, incidents and recoveries.
- **Controls:** pause, speed (1×, 4×), reset.
- **Simulated vs actual.** Every synthetic figure is labelled *Simulated*. One panel shows two **actual** measurements:
  - the round-trip time of real requests to this site's `GET /api/lab/ping`;
  - the CPU time this browser spends computing each simulation tick.

  They are visually and textually distinct.

### 6. API Explorer: real local endpoints

These are real route handlers that only touch in-memory synthetic data, so response times are actual measurements:

| Endpoint | Demonstrates |
|---|---|
| `GET /api/lab/demo/products?category&limit` | Query parameters; 400 on invalid input |
| `GET /api/lab/demo/products/{id}` | Path parameters; 404 |
| `POST /api/lab/demo/orders` | JSON body validation (Zod, server-side); 201, 400, 413, 415 |
| `GET /api/lab/demo/slow?delay` | Latency (capped at 2,000 ms); client-side timeouts |

Endpoint limits:

- 8 KB request bodies;
- 120 requests per minute per client, returning 429 with `Retry-After`;
- `Cache-Control: no-store`;
- nothing is persisted (an "order" is validated and echoed with an id, never stored).

The client shows the request it will send, then the status, measured time, size, selected headers and body. Timeouts and network errors are handled by `AbortController`.

### 7. Real-time stream

- **Generation.** A seeded Poisson process generates synthetic product events (page views, sign-ups, purchases, errors) in the browser at an adjustable rate. It shows bursts, plus pause and reset.
- **Aggregation.** A pure aggregator keeps a rolling 60-second window per second and per type in a fixed-size ring buffer, so memory is constant.
- **Rendering.** A Canvas 2D throughput chart redraws on `requestAnimationFrame` only when data changed. Single-hue bars by type and a sampled event feed sit alongside it.
- **Actual metrics.** Frame time and draw cost are measured, and shown separately from the synthetic numbers.

### 8. Procedural geometry

A pure geometry module generates three parametric families:

- torus knot (p, q, tube radius, segments);
- superformula surface (m, n1, n2, n3);
- Lissajous ribbon (a, b, phase).

It produces vertices and edges, rotates them with matrices, and projects them with perspective. The renderer draws depth-sorted edges on Canvas 2D. It is lazy-loaded.

**Controls:** sliders, a shape selector, drag or arrow keys to rotate, Reset. A live text summary (vertex and edge count, rotation) gives screen readers the state. The rendering itself is a canvas with an accessible description.

## Consequences

- New tokens: none for colors. Charts use `--chart-1/2`, and stream bars and lines use `chart-1`.
- Each new Lab page must stay within the 180 KB first-load budget (measured), with lazy chunks excluded by definition.
- `/lab` is `live`, and the Lab index replaces the "in preparation" preview.
- New server surface: five small route handlers (one ping, four demo endpoints), integration-tested like `/api/cortex`.
- **Measured (2026-12-02):**
  - **First-load JavaScript** (compressed transfer of scripts in the page HTML, Chrome mobile profile, local production build, median of 3): `/lab` 144 KB, Pulse 153 KB, API Explorer 150 KB, Event Stream 147 KB, Procedural Geometry 148 KB. All are within 180 KB. The stream and geometry code arrives afterwards as lazy chunks of about 5–6 KB.
  - **Tests:** 10 Pulse, 7 API Explorer, 9 stream and geometry unit tests; 10 integration tests for the demo API and ping; 10 Playwright scenarios on desktop and mobile Chrome, with axe-core finding no violations.
- **Found and fixed by the tests:**
  - faint exhibit numerals at 1.81:1, raised to 3.36:1;
  - a request preview that scrolled but couldn't be focused;
  - a negative-time crash in the stream engine on the first animation frame;
  - horizontal overflow on phones from an absolutely positioned visually hidden element escaping its scroll container.
- **Not covered by an automated test:** the error boundary's crash and restart path (there's no component test runner yet; see the roadmap).
