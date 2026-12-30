export function CategorySwitcher() {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-void-border bg-void-card p-1">
      <span className="rounded-full bg-accent/15 border border-accent/30 text-accent text-[11px] font-semibold uppercase tracking-wider px-4 py-1.5">
        Men <span className="opacity-70">[Active]</span>
      </span>
      <span className="rounded-full text-neutral-600 text-[11px] font-semibold uppercase tracking-wider px-4 py-1.5 cursor-not-allowed select-none">
        Female <span className="opacity-70">[Coming Soon]</span>
      </span>
    </div>
  );
}
