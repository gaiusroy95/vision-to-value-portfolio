/** Static stand-in while a lazy experiment's code loads (no animation). */
export function ExperimentPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-96 items-center justify-center border border-border bg-surface-1">
      <p className="font-mono text-label text-fg-subtle uppercase">Loading {label}…</p>
    </div>
  );
}
