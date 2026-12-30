import type { PaymentProvider } from './types';
import { paystackProvider } from './paystack';
import { flutterwaveProvider } from './flutterwave';
import { stripeProvider } from './stripe';

const providers: Record<string, PaymentProvider> = {
  paystack: paystackProvider,
  flutterwave: flutterwaveProvider,
  stripe: stripeProvider,
};

/** Which provider is active, picked via the `PAYMENT_PROVIDER` env var (defaults to 'paystack'). */
export function getActiveProviderName(): string {
  return process.env.PAYMENT_PROVIDER || 'paystack';
}

export function getPaymentProvider(): PaymentProvider {
  const name = getActiveProviderName();
  const provider = providers[name];
  if (!provider) {
    throw new Error(`Unknown PAYMENT_PROVIDER "${name}". Valid options: ${Object.keys(providers).join(', ')}`);
  }
  return provider;
}

export function getProviderByName(name: string): PaymentProvider | null {
  return providers[name] ?? null;
}

export class PaymentNotConfiguredError extends Error {
  constructor(public providerName: string, public envVarHint: string) {
    super(`Payment provider ${providerName} is not configured — set ${envVarHint} in your environment.`);
  }
}

export { providers };
export type { PaymentProvider };
