import crypto from 'crypto';
import type { PaymentProvider, InitCheckoutParams, WebhookEvent } from './types';

const FLW_API = 'https://api.flutterwave.com/v3';

export const flutterwaveProvider: PaymentProvider = {
  name: 'flutterwave',

  isConfigured() {
    return !!process.env.FLUTTERWAVE_SECRET_KEY;
  },

  async initCheckout({ amountKobo, email, reference, metadata }: InitCheckoutParams) {
    const secretKey = process.env.FLUTTERWAVE_SECRET_KEY;
    if (!secretKey) {
      throw new Error('FLUTTERWAVE_SECRET_KEY is not set');
    }

    const res = await fetch(`${FLW_API}/payments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tx_ref: reference,
        amount: amountKobo / 100,
        currency: 'NGN',
        redirect_url: `${process.env.NEXTAUTH_URL ?? ''}/account?tab=pending`,
        customer: { email },
        meta: metadata,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data?.data?.link) {
      throw new Error(data?.message || 'Failed to initialize Flutterwave transaction');
    }

    return { redirectUrl: data.data.link as string };
  },

  verifyWebhookSignature(_rawBody: string, headers: Headers) {
    const secretHash = process.env.FLUTTERWAVE_SECRET_HASH;
    if (!secretHash) return false;
    const signature = headers.get('verif-hash');
    if (!signature) return false;
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(secretHash));
  },

  parseWebhookEvent(rawBody: string): WebhookEvent | null {
    try {
      const event = JSON.parse(rawBody);
      const data = event.data;
      if (!data) return null;
      return {
        reference: data.tx_ref,
        status: data.status === 'successful' ? 'success' : 'failed',
        amount: Math.round(Number(data.amount) * 100),
      };
    } catch {
      return null;
    }
  },
};
