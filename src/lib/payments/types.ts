export interface InitCheckoutParams {
  /** Amount in the smallest currency unit (kobo/cents). */
  amountKobo: number;
  email: string;
  reference: string;
  metadata: Record<string, unknown>;
}

export interface InitCheckoutResult {
  redirectUrl: string;
}

export interface WebhookEvent {
  reference: string;
  status: 'success' | 'failed';
  amount: number;
}

export interface PaymentProvider {
  name: string;
  /** Returns null (instead of throwing) when the provider's required env vars are missing. */
  isConfigured(): boolean;
  initCheckout(params: InitCheckoutParams): Promise<InitCheckoutResult>;
  verifyWebhookSignature(rawBody: string, headers: Headers): boolean;
  parseWebhookEvent(rawBody: string): WebhookEvent | null;
}
