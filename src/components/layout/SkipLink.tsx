export const MAIN_CONTENT_ID = "main-content";

/** First focusable element on every page (DESIGN_SYSTEM §7.2). */
export function SkipLink() {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only z-50 bg-accent-value px-4 py-3 text-body-s font-medium text-on-value no-underline focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
    >
      Skip to content
    </a>
  );
}
