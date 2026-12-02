"use client";

import dynamic from "next/dynamic";
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";

import { StageGlyph, stageNames } from "@/components/ui/Stage";
import { useHydrated, useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { cn } from "@/lib/utils/cn";
import { type Stage } from "@/types/content";

/** Canvas code is only downloaded where it will run (desktop, motion allowed). */
const HeroCanvas = dynamic(() => import("@/features/hero/HeroCanvas"), { ssr: false });

export const CANVAS_QUERY = "(min-width: 64rem) and (prefers-reduced-motion: no-preference)";

type Mode = "pending" | "canvas" | "static";

interface HeroState {
  mode: Mode;
  stage: number;
  replayToken: number;
  setStage: (stage: number) => void;
  markUnsupported: () => void;
  replay: () => void;
}

const HeroContext = createContext<HeroState | null>(null);

function useHero(): HeroState {
  const value = useContext(HeroContext);
  if (!value) throw new Error("Hero components must be rendered inside <HeroProvider>.");
  return value;
}

/** Shares the animation stage between the art (inside the h1) and its caption. */
export function HeroProvider({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const eligible = useMediaQuery(CANVAS_QUERY);
  const [unsupported, setUnsupported] = useState(false);
  const [stage, setStage] = useState(3);
  const [replayToken, setReplayToken] = useState(0);

  const mode: Mode = !hydrated ? "pending" : eligible && !unsupported ? "canvas" : "static";

  const markUnsupported = useCallback(() => setUnsupported(true), []);
  const replay = useCallback(() => setReplayToken((token) => token + 1), []);

  const value = useMemo<HeroState>(
    () => ({
      mode,
      // Static and pending modes always show the finished object.
      stage: mode === "canvas" ? stage : 3,
      replayToken,
      setStage,
      markUnsupported,
      replay,
    }),
    [mode, stage, replayToken, markUnsupported, replay],
  );

  return <HeroContext.Provider value={value}>{children}</HeroContext.Provider>;
}

/**
 * The art slot. `fallback` is the server-rendered static SVG; it stays visible
 * on small screens, under reduced motion and without canvas. On eligible
 * desktops it is hidden (globals.css) and the canvas plays from F0 — which starts
 * almost empty, so there's no visible swap.
 */
export function HeroArt({ fallback }: { fallback: ReactNode }) {
  const { mode, replayToken, setStage, markUnsupported } = useHero();
  return (
    <span data-hero-art="" data-mode={mode} className="absolute inset-0 block">
      <span data-hero-static="" className="absolute inset-0 flex items-end">
        {fallback}
      </span>
      {mode === "canvas" && (
        <HeroCanvas replayToken={replayToken} onStage={setStage} onUnsupported={markUnsupported} />
      )}
    </span>
  );
}

const STAGES: Stage[] = ["F0", "F1", "F2", "F3"];

/** Technical caption: the Fidelity Scale, synchronised with the animation. */
export function HeroStageCaption({ className }: { className?: string }) {
  const { mode, stage, replay } = useHero();
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <ol className="grid grid-cols-4 gap-3" role="list" aria-label="Fidelity Scale">
        {STAGES.map((code, i) => {
          const reached = i <= stage;
          const current = i === stage;
          return (
            <li
              key={code}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex flex-col gap-2 border-t pt-3 transition-feedback",
                current ? "border-fg" : reached ? "border-border-strong" : "border-border",
              )}
            >
              <StageGlyph
                stage={code}
                className={cn("transition-feedback", !reached && "opacity-30")}
              />
              <span
                className={cn(
                  "font-mono text-label uppercase transition-feedback",
                  current ? "text-fg" : "text-fg-subtle",
                )}
              >
                <span className="block">{code}</span>
                <span className="block">{stageNames[code]}</span>
              </span>
            </li>
          );
        })}
      </ol>
      {mode === "canvas" && (
        <button
          type="button"
          onClick={replay}
          disabled={stage < 3}
          className="group/replay inline-flex min-h-11 items-center gap-2 self-start font-mono text-label text-fg-muted uppercase transition-feedback is-hover:text-fg is-disabled:opacity-40"
        >
          <span aria-hidden="true" className="transition-state group-is-hover/replay:-rotate-90">
            ↺
          </span>
          Replay transformation
        </button>
      )}
    </div>
  );
}
