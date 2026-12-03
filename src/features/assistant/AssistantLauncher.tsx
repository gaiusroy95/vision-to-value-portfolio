"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { assistantLauncherCopy as assistantCopy } from "@/content/assistant";

/** The panel (and its code) loads only after the first click. */
const AssistantPanel = dynamic(() => import("./AssistantPanel"), { ssr: false });

/**
 * Header launcher for the portfolio assistant (ADR 0011). Quiet by design:
 * a plain text button, never opens by itself, never animates or badges.
 */
export function AssistantLauncher({
  aiAvailable,
  aiModel,
}: {
  aiAvailable: boolean;
  aiModel: string | null;
}) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={assistantCopy.launcher}
        aria-expanded={open}
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
        className="inline-flex min-h-11 items-center gap-2 font-mono text-label text-fg-muted uppercase transition-feedback is-hover:text-fg"
      >
        <span aria-hidden="true" className="size-1.5 border border-current" />
        <span className="lg:hidden">{assistantCopy.launcherShort}</span>
        <span className="hidden lg:inline">{assistantCopy.launcher}</span>
      </button>
      {mounted && (
        <AssistantPanel
          open={open}
          onClose={() => setOpen(false)}
          aiAvailable={aiAvailable}
          aiModel={aiModel}
        />
      )}
    </>
  );
}
