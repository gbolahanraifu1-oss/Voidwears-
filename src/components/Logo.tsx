export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 180 180"
        width={28}
        height={28}
        className="h-7 w-7 shrink-0"
        aria-hidden="true"
      >
        <style>{`
          .vw-stroke {
            fill-opacity: 0;
            stroke: #FFFFFF;
            stroke-width: 2.8;
            stroke-dasharray: 640;
            stroke-dashoffset: 640;
            animation: vwDrawStroke 1.6s cubic-bezier(0.22,1,0.36,1) forwards, vwFillIn 0.55s ease 1.15s forwards;
          }
          @keyframes vwDrawStroke { to { stroke-dashoffset: 0; } }
          @keyframes vwFillIn { to { fill-opacity: 1; stroke-opacity: 0.15; } }
        `}</style>
        <g>
          <path
            className="vw-stroke"
            d="M8 14 H44 L72 114 L90 54 L108 114 L136 14 H172 L124 166 H98 L90 132 L82 166 H56 L8 14 Z"
            fill="#FFFFFF"
          />
          <path d="M64 14 H116 L90 68 Z" fill="#090305" />
          <path d="M77 14 H103 L90 42 Z" fill="#E11D48" />
          <polygon points="90,104 97,132 90,170 83,132" fill="#090305" />
        </g>
      </svg>
      <span className="text-[13px] font-semibold tracking-[0.22em] uppercase">
        Void Wears
      </span>
    </div>
  );
}
