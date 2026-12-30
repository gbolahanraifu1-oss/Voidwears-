const steps = [
  {
    title: 'Create an account',
    desc: 'Sign up once — your cart, orders and support history follow you across devices.',
  },
  {
    title: 'One-time payment',
    desc: 'Pick your size & color, then pay securely in a single transaction.',
  },
  {
    title: 'Vendor check',
    desc: 'We verify stock with the vendor against the exact item you ordered.',
  },
  {
    title: 'Admin-set delivery date',
    desc: 'Once approved, we schedule a delivery date — visible on your account.',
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
