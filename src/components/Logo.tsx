export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M2 3L12 21L22 3" stroke="white" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M7 3L12 12L17 3" stroke="#22c55e" strokeWidth="2.4" strokeLinejoin="round" />
      </svg>
      <span className="text-sm font-bold tracking-[0.25em] uppercase">Void Wears</span>
    </div>
  );
}
