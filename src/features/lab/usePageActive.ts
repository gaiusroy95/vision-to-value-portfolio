"use client";

import { type RefObject, useEffect, useState } from "react";

/**
 * True while the tab is visible and the element is at least partly on screen.
 * Experiments use it to stop timers and animation frames when nobody is
 * looking, so they never cost anything in the background (ADR 0010).
 */
export function usePageActive(ref: RefObject<HTMLElement | null>): boolean {
  const [visible, setVisible] = useState(true);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry?.isIntersecting ?? true),
      {
        rootMargin: "100px",
      },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return visible && onScreen;
}
