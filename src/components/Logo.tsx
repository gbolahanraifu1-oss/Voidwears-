export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img src="/logo.svg" alt="" width={28} height={28} className="h-7 w-7" />
      <span className="text-[13px] font-semibold tracking-[0.22em] uppercase">Void Wears</span>
    </div>
  );
}