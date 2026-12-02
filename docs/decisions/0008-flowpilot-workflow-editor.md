# 0008 — FlowPilot: workflow automation editor (Lab)

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 5, Lab (requested as "Phase 09: FlowPilot")

## Context

Demonstrate software architecture, automation, state management, API design and complex interactive UI with a functional visual workflow editor at `/lab/flowpilot`, and a case study at `/work/flowpilot`. It needs:

- trigger, action and condition nodes; connections; editable configuration;
- validation, templates, simulated execution with step-by-step logs, success and failure states, duration measurements, and reset and restart;
- three working workflows: customer onboarding, invoice processing, support ticket classification;
- deterministic local execution on synthetic data, with no real emails, payments or external transfers, and simulated integrations labelled as such;
- an execution engine separate from the editor.

## Options: graph library

| Option | Cost | Verdict |
|---|---|---|
| React Flow (`@xyflow/react` 13.0.3) | **86.8 KB gzipped** JS + 2.8 KB CSS, measured by bundling its main exports with esbuild (React external) | Rejected. On top of the ~146 KB framework floor it alone exceeds the 180 KB Lab budget (`QUALITY_STANDARDS.md §3`), and its theme CSS would need overriding |
| Purpose-built SVG + HTML canvas | ~23 KB gzipped for the entire feature (engine + editor), measured from the production chunk | **Chosen.** Fixed-size nodes, orthogonal edges, drag-to-move and drag-to-connect are a small, testable amount of code |

## Decision

### Architecture

```
src/features/flowpilot/
  engine/            framework-free, no DOM, no clock except an injectable timer
    model.ts         types, limits, strict parser for untrusted JSON
    catalog.ts       17 node types: fields, ports, data written, pure executors
    paths.ts         data paths, {{templates}}, deterministic hashing
    graph.ts         topological order, cycle detection, ancestors/descendants
    validate.ts      structural, configuration and data-flow rules
    execute.ts       deterministic executor, retries, error policies, timing
    templates.ts     3 workflows × 14 synthetic scenarios
    sample-data.ts   synthetic vendors, purchase orders, teams, keyword rules
  editor/            React; produces workflow JSON, never executes
    state.ts         pure reducer: add/move/update/remove/connect, undo/redo (50), edit coalescing
    geometry.ts      node size, port anchors, orthogonal edge routes
    Canvas.tsx, Inspector.tsx, RunPanel.tsx
  FlowPilotWorkspace.tsx
```

### Data model

- **Workflow:** `{ id, name, description, nodes, edges }`. Limits: 24 nodes, 48 edges, 60-character labels, 400-character settings.
- **Node:** `{ id, type, label, position, config, errorPolicy? }`. `type` selects a catalog definition. Only actions take an `errorPolicy` (`retries` 0–3, `onError` stop or continue).
- **Edge:** `{ id, source, sourcePort, target }`. Ports: `out`; conditions use `true` and `false`.
- **Run data:** one object. The trigger payload is at `trigger`; each step writes one declared top-level key. Steps read data through dotted paths and `{{path}}` templates.

### Execution strategy

1. Validate; any error refuses the run (`invalid`).
2. Visit nodes in topological order, with ties broken by canvas position, so each node runs at most once and after all of its inputs.
3. A node runs if at least one incoming edge is active. An edge is active when its source succeeded, or failed with `continue`, and the edge leaves the port the source chose. Otherwise the node is skipped, and the log says why.
4. Simulated outages (scenario `faults`) return transient 503s. Transient errors are retried with a modelled backoff of 200 ms × 2ⁿ; permanent errors are never retried. A crashing executor becomes a failed step, never an exception.
5. A failure ends the run unless the action continues on error, in which case the run ends as `completed_with_errors`.
6. **Timing:** `simulatedMs` is modelled service latency, never waited for. `engineMs` is measured CPU time per step, from an injectable clock, which tests fix. Browsers round timers to ~0.1 ms, which the UI states.
7. The engine returns the whole run; the editor replays it step by step, or instantly under reduced motion.

### Validation rules

- **Structure:**
  - exactly one trigger;
  - no edges into it;
  - no cycles, self-loops, duplicates, dangling edges or invalid ports;
  - unknown types rejected;
  - a size limit.
- **Configuration:**
  - required fields;
  - number ranges;
  - select options;
  - path and template syntax;
  - condition values (numeric for greater-than and less-than);
  - error policies on actions only.
- **Data flow:** every referenced root, including implicit `requires`, must be produced by an ancestor of the node.
- **Warnings (non-blocking):** unreachable nodes; conditions with no branches.

The editor also refuses invalid connections up front (`canConnect`), with a reason.

### Honesty and safety

- The Lab status is `SIMULATION`.
- Integration steps carry "Sim" on the canvas and "Simulated X" in the inspector. Their log lines are tagged `[sim]` and state what *would* have happened: "Not sent", "No money moved". Emails are masked in logs.
- Nothing leaves the browser.
- The approval step says it is decided by rule, with no person asked.
- The ticket classifier says it uses keyword rules, with no AI model involved.

### Accessibility

- **Canvas nodes** are focusable buttons with descriptive names (kind, simulated integration, run state, issue count).
- **Keyboard:** arrow keys move a step (Shift moves further), Enter selects it, Delete removes it.
- **Connections** can be made and removed from the inspector, the keyboard alternative to dragging.
- **Validation issues** link to their step, and invalid fields use `aria-invalid` and `aria-describedby`.
- **Run outcomes** are announced in a polite live region.
- **Reduced motion** reveals the run instantly.

## Consequences

- **First-load JS:** `/lab/flowpilot` loads **169 KB** of JavaScript, within the 180 KB Lab budget. This counts the scripts in the page's HTML, by compressed transfer size, on a mobile profile in Chrome against a local production build, traced through the DevTools protocol. Afterwards, link prefetching fetches another 14 KB for the linked Home and case-study pages (the hero chunk and `next/image`), so **182 KB** is transferred in the first seconds.
- **No Zod in client code.** The first FlowPilot build transferred 206 KB in total, because Zod (31 KB) was used to parse session storage, so the parser is hand-written. Moving Cortex's `LIMITS` to `cortex/engine/limits.ts` did the same for `/lab/cortex`: total JS transferred on load fell from 199 KB to 168 KB.
- `Project` gained `specification` (data model, algorithms, rules), rendered in the case study's Approach stage.
- `/work/flowpilot` is published as verified and completed; it appears under "Automate my business".
- **Tests:** 55 Vitest tests (engine, validation, parser, reducer) and 9 Playwright scenarios on desktop and mobile. The pointer-drag scenario runs on desktop only.
- **Not built:** real connectors, persistence beyond the session, loops, schedules and long-running waits.
