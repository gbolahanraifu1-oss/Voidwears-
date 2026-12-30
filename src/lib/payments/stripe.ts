import Stripe from 'stripe';
import type { PaymentProvider, InitCheckoutParams, WebhookEvent } from './types';

function getClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  return new Stripe(key);
}

export const stripeProvider: PaymentProvider = {
  name: 'stripe',

  isConfigured() {
    return !!process.env.STRIPE_SECRET_KEY && !!process.env.STRIPE_WEBHOOK_SECRET;
  },

  async initCheckout({ amountKobo, email, reference, metadata }: InitCheckoutParams) {
    const stripe = getClient();
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: email,
      client_reference_id: reference,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            unit_amount: amountKobo,
            product_data: { name: 'VoidWears order' },
          },
          quantity: 1,
        },
      ],
      metadata: { reference, ...flattenMetadata(metadata) },
      success_url: `${process.env.NEXTAUTH_URL ?? ''}/account?tab=pending&success=1`,
      cancel_url: `${process.env.NEXTAUTH_URL ?? ''}/checkout?canceled=1`,
    });

    if (!session.url) throw new Error('Stripe did not return a checkout URL');
    return { redirectUrl: session.url };
  },

  verifyWebhookSignature(rawBody: string, headers: Headers) {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    const sig = headers.get('stripe-signature');
    if (!webhookSecret || !sig) return false;
    try {
      const stripe = getClient();
      stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
      return true;
    } catch {
      return false;
    }
  },

  parseWebhookEvent(rawBody: string): WebhookEvent | null {
    try {
      const event = JSON.parse(rawBody);
      if (event.type !== 'checkout.session.completed') return null;
      const session = event.data.object;
      return {
        reference: session.client_reference_id || session.metadata?.reference,
        status: session.payment_status === 'paid' ? 'success' : 'failed',
        amount: session.amount_total,
      };
    } catch {
      return null;
    }
  },
};

function flattenMetadata(metadata: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(metadata)) {
    out[k] = typeof v === 'string' ? v : JSON.stringify(v);
  }
  return out;
}
