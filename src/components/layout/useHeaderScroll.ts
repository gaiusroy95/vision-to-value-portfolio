"use client";

import { type RefObject, useEffect, useState } from "react";

interface HeaderScrollState {
  /** Page has scrolled away from the top: show the hairline. */
  scrolled: boolean;
  /** Reader is scrolling down through content: tuck the header away. */
  hidden: boolean;
}

const SCROLLED_AT = 8;
const HIDE_AFTER = 160;
const DELTA = 6;

/**
 * Header scroll behaviour: reveal on any upward scroll, hide while reading
 * downward, never hide while the header contains focus.
 */
export function useHeaderScroll(headerRef: RefObject<HTMLElement | null>): HeaderScrollState {
  const [state, setState] = useState<HeaderScrollState>({ scrolled: false, hidden: false });

  useEffect(() => {
    let lastY = window.scrollY;
    let hidden = false;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const hasFocus = headerRef.current?.contains(document.activeElement) ?? false;
      if (y < HIDE_AFTER || hasFocus) hidden = false;
      else if (y > lastY + DELTA) hidden = true;
      else if (y < lastY - DELTA) hidden = false;
      if (Math.abs(y - lastY) > DELTA || y < HIDE_AFTER) lastY = y;
      const next = { hidden, scrolled: y > SCROLLED_AT };
      setState((previous) =>
        previous.hidden === next.hidden && previous.scrolled === next.scrolled ? previous : next,
      );
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [headerRef]);

  return state;
}
