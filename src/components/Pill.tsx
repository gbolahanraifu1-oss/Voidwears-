'use client';

import { type ButtonHTMLAttributes, type ReactNode } from 'react';

interface PillProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  active?: boolean;
  disabled?: boolean;
  variant?: 'solid' | 'outline' | 'ghost';
}

export function Pill({ children, active, disabled, variant = 'outline', className = '', ...rest }: PillProps) {
  const base =
    'inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

  const variants: Record<string, string> = {
    solid: 'bg-white text-black hover:bg-neutral-200',
    outline: 'border border-void-border text-neutral-200 hover:border-neutral-500 bg-transparent',
    ghost: 'text-neutral-400 hover:text-white bg-transparent',
  };

  const activeClasses = active ? 'bg-accent/15 border-accent text-accent' : '';

  return (
    <button
      disabled={disabled}
      className={`${base} ${activeClasses || variants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
