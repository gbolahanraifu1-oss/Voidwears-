const steps = [
  {
    title: 'Create an account',
    desc: 'Sign up once. Your cart, orders, and messages stay with you on any device.',
  },
  {
    title: 'One-time payment',
    desc: 'Choose your size and color, then pay securely in a single checkout.',
  },
  {
    title: 'Prepared to ship',
    desc: 'Your piece is packed with care and held until it is ready to leave.',
  },
  {
    title: 'Delivery date',
    desc: 'A delivery date appears in your account before your order is on its way.',
  },
];

export function HowItWorks() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
      <h2 className="text-lg font-semibold mb-8">How Ordering Works</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {steps.map((step, i) => (
          <div key={step.title} className="rounded-2xl border border-void-border bg-void-card p-5">
            <span className="text-xs font-mono text-accent">{String(i + 1).padStart(2, '0')}</span>
            <p className="mt-3 text-sm font-semibold">{step.title}</p>
            <p className="mt-1 text-xs text-neutral-400 leading-relaxed">{step.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
      <h2 className="text-lg font-semibold mb-8">How Ordering Works</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {steps.map((step, i) => (
          <div key={step.title} className="rounded-2xl border border-void-border bg-void-card p-5">
            <span className="text-xs font-mono text-accent">{String(i + 1).padStart(2, '0')}</span>
            <p className="mt-3 text-sm font-semibold">{step.title}</p>
            <p className="mt-1 text-xs text-neutral-400 leading-relaxed">{step.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
