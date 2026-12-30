import crypto from 'crypto';
import type { PaymentProvider, InitCheckoutParams, WebhookEvent } from './types';

const PAYSTACK_API = 'https://api.paystack.co';

export const paystackProvider: PaymentProvider = {
  name: 'paystack',

  isConfigured() {
    return !!process.env.PAYSTACK_SECRET_KEY;
  },

  async initCheckout({ amountKobo, email, reference, metadata }: InitCheckoutParams) {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      throw new Error('PAYSTACK_SECRET_KEY is not set');
    }

    const res = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountKobo,
        reference,
        metadata,
        callback_url: `${process.env.NEXTAUTH_URL ?? ''}/account?tab=pending`,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data?.data?.authorization_url) {
      throw new Error(data?.message || 'Failed to initialize Paystack transaction');
    }

    return { redirectUrl: data.data.authorization_url as string };
  },

  verifyWebhookSignature(rawBody: string, headers: Headers) {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) return false;
    const signature = headers.get('x-paystack-signature');
    if (!signature) return false;
    const hash = crypto.createHmac('sha512', secretKey).update(rawBody).digest('hex');
    return hash === signature;
  },

  parseWebhookEvent(rawBody: string): WebhookEvent | null {
    try {
      const event = JSON.parse(rawBody);
      if (event.event !== 'charge.success' && event.event !== 'charge.failed') return null;
      const data = event.data;
      return {
        reference: data.reference,
        status: event.event === 'charge.success' ? 'success' : 'failed',
        amount: data.amount,
      };
    } catch {
      return null;
    }
  },
};
