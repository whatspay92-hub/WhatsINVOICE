import {
  createId,
  createIdempotencyKey,
  PaymentError,
  PaymentStatus,
  timingSafeEqualString,
  sha256,
} from '@whatsinvoice/shared';

export interface CreatePaymentInput {
  amountCents: number;
  currency: string;
  phone?: string;
  method?: 'mobile_money' | 'card' | 'other';
  description?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
  returnUrl?: string;
  webhookUrl?: string;
}

export interface CreatePaymentResult {
  providerPaymentId: string;
  status: PaymentStatus;
  checkoutUrl?: string;
  raw?: Record<string, unknown>;
}

export interface PaymentStatusResult {
  providerPaymentId: string;
  status: PaymentStatus;
  paidAt?: Date;
  failureReason?: string;
}

export interface WebhookVerificationResult {
  valid: boolean;
  eventId: string;
  eventType: string;
  providerPaymentId?: string;
  status?: PaymentStatus;
  payload: Record<string, unknown>;
}

export interface RefundInput {
  providerPaymentId: string;
  amountCents?: number;
  reason?: string;
  idempotencyKey?: string;
}

export interface PaymentProvider {
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  getPaymentStatus(providerPaymentId: string): Promise<PaymentStatusResult>;
  verifyWebhook(headers: Record<string, string | undefined>, rawBody: string): Promise<WebhookVerificationResult>;
  refundPayment(input: RefundInput): Promise<PaymentStatusResult>;
}

const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: ['PROCESSING', 'SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED'],
  PROCESSING: ['SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED'],
  SUCCESS: ['REFUNDED'],
  FAILED: [],
  CANCELLED: [],
  EXPIRED: [],
  REFUNDED: [],
};

export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus): boolean {
  if (from === to) return true;
  return PAYMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Explicit mock — never pretend real money moves. */
export class MockPaymentProvider implements PaymentProvider {
  readonly payments = new Map<string, CreatePaymentResult & { amountCents: number; currency: string }>();

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const providerPaymentId = `mock_pay_${createId()}`;
    const result: CreatePaymentResult = {
      providerPaymentId,
      status: 'PENDING',
      checkoutUrl: `/pay/mock/${providerPaymentId}`,
      raw: { mock: true, idempotencyKey: input.idempotencyKey ?? createIdempotencyKey() },
    };
    this.payments.set(providerPaymentId, {
      ...result,
      amountCents: input.amountCents,
      currency: input.currency,
    });
    return result;
  }

  async getPaymentStatus(providerPaymentId: string): Promise<PaymentStatusResult> {
    const p = this.payments.get(providerPaymentId);
    if (!p) throw new PaymentError('Payment not found', { providerPaymentId });
    return { providerPaymentId, status: p.status };
  }

  async verifyWebhook(
    headers: Record<string, string | undefined>,
    rawBody: string,
  ): Promise<WebhookVerificationResult> {
    const secret = headers['x-mock-webhook-secret'] ?? '';
    // In mock mode accept dedicated header or unsigned local payloads tagged mock
    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    if (payload.provider !== 'mock' && secret !== 'mock-secret') {
      return {
        valid: false,
        eventId: 'invalid',
        eventType: 'unknown',
        payload,
      };
    }

    const status = (payload.status as PaymentStatus) ?? 'SUCCESS';
    const providerPaymentId = String(payload.providerPaymentId ?? '');
    if (providerPaymentId && this.payments.has(providerPaymentId)) {
      const existing = this.payments.get(providerPaymentId)!;
      if (canTransitionPayment(existing.status, status)) {
        existing.status = status;
      }
    }

    return {
      valid: true,
      eventId: String(payload.eventId ?? createId()),
      eventType: String(payload.eventType ?? 'payment.updated'),
      providerPaymentId,
      status,
      payload,
    };
  }

  async refundPayment(input: RefundInput): Promise<PaymentStatusResult> {
    const p = this.payments.get(input.providerPaymentId);
    if (!p) throw new PaymentError('Payment not found');
    if (!canTransitionPayment(p.status, 'REFUNDED')) {
      throw new PaymentError(`Cannot refund payment in status ${p.status}`);
    }
    p.status = 'REFUNDED';
    return { providerPaymentId: input.providerPaymentId, status: 'REFUNDED' };
  }

  /** Test helper: simulate successful push payment */
  async simulateSuccess(providerPaymentId: string): Promise<void> {
    const p = this.payments.get(providerPaymentId);
    if (!p) throw new PaymentError('Payment not found');
    p.status = 'SUCCESS';
  }
}

/**
 * SimplyPaye adapter.
 *
 * Do NOT invent endpoints. Credentials come from env.
 * Missing official docs → this provider fails with an explicit TODO.
 *
 * Expected env (see .env.example):
 * SIMPLYPAYE_BASE_URL, SIMPLYPAYE_API_KEY, SIMPLYPAYE_SECRET,
 * SIMPLYPAYE_WEBHOOK_SECRET, SIMPLYPAYE_MERCHANT_ID
 */
export class SimplyPayeProvider implements PaymentProvider {
  constructor(
    private readonly config: {
      baseUrl: string;
      apiKey: string;
      secret: string;
      webhookSecret: string;
      merchantId: string;
    },
  ) {}

  async createPayment(_input: CreatePaymentInput): Promise<CreatePaymentResult> {
    throw new PaymentError(
      'SimplyPayeProvider is not wired: official API endpoints are not available in this repository. Use MockPaymentProvider until docs/credentials are provided.',
      {
        todo: 'Map SimplyPaye create payment + Mobile Money Push endpoints from official docs',
        merchantId: this.config.merchantId,
      },
    );
  }

  async getPaymentStatus(_providerPaymentId: string): Promise<PaymentStatusResult> {
    throw new PaymentError('SimplyPaye getPaymentStatus not wired');
  }

  async verifyWebhook(
    headers: Record<string, string | undefined>,
    rawBody: string,
  ): Promise<WebhookVerificationResult> {
    const signature = headers['x-simplypaye-signature'] ?? headers['x-signature'] ?? '';
    const expected = sha256(`${this.config.webhookSecret}.${rawBody}`);
    // Placeholder verification — replace with official signature scheme from SimplyPaye docs
    const valid = Boolean(signature) && timingSafeEqualString(signature, expected);
    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    return {
      valid,
      eventId: String(payload.eventId ?? payload.id ?? ''),
      eventType: String(payload.eventType ?? payload.type ?? 'unknown'),
      providerPaymentId: payload.paymentId ? String(payload.paymentId) : undefined,
      status: payload.status as PaymentStatus | undefined,
      payload,
    };
  }

  async refundPayment(_input: RefundInput): Promise<PaymentStatusResult> {
    throw new PaymentError('SimplyPaye refund not wired');
  }
}

export function createPaymentProvider(options: {
  enableSimplyPaye: boolean;
  enableMock: boolean;
  simplyPaye?: {
    baseUrl: string;
    apiKey: string;
    secret: string;
    webhookSecret: string;
    merchantId: string;
  };
}): PaymentProvider {
  if (
    options.enableSimplyPaye &&
    options.simplyPaye?.baseUrl &&
    options.simplyPaye.apiKey &&
    options.simplyPaye.secret
  ) {
    return new SimplyPayeProvider(options.simplyPaye);
  }
  if (options.enableMock !== false) {
    return new MockPaymentProvider();
  }
  throw new PaymentError('No payment provider configured');
}
