'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';

export function FlipImage({
  frontSrc,
  backSrc,
  alt,
  overlayTopLeft,
  overlayTopRight,
  showLabels = true,
  rounded = 'rounded-xl',
  sizes = '(max-width: 768px) 50vw, 25vw',
  priority = false,
}: {
  frontSrc: string;
  backSrc: string;
  alt: string;
  overlayTopLeft?: ReactNode;
  overlayTopRight?: ReactNode;
  showLabels?: boolean;
  rounded?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="w-full">
      <div className={`flip-scene relative w-full aspect-[3/4] overflow-hidden bg-void-card2 ${rounded}`}>
        {overlayTopLeft ? <div className="absolute top-2 left-2 z-10">{overlayTopLeft}</div> : null}
        {overlayTopRight ? <div className="absolute top-2 right-2 z-10">{overlayTopRight}</div> : null}

        <div
          className={`flip-card ${flipped ? 'is-flipped' : ''} cursor-pointer`}
          onClick={() => setFlipped((f) => !f)}
          role="button"
          aria-label="Toggle front and back view"
        >
          <div className="flip-face">
            <Image src={frontSrc} alt={`${alt} — front`} fill sizes={sizes} className="object-cover" priority={priority} />
          </div>
          <div className="flip-face flip-face-back">
            <Image src={backSrc} alt={`${alt} — back`} fill sizes={sizes} className="object-cover" />
          </div>
        </div>
      </div>

      {showLabels ? (
        <div className="flex items-center gap-3 mt-2 px-0.5">
          <button
            onClick={() => setFlipped(false)}
            className={`text-[10px] font-semibold uppercase tracking-widest transition-colors ${
              !flipped ? 'text-white' : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            Front
          </button>
          <span className="text-neutral-700">/</span>
          <button
            onClick={() => setFlipped(true)}
            className={`text-[10px] font-semibold uppercase tracking-widest transition-colors ${
              flipped ? 'text-white' : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            Back
          </button>
        </div>
      ) : null}
    </div>
  );
}
