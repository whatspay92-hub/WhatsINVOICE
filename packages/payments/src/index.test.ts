import { describe, expect, it } from 'vitest';
import { canTransitionPayment, MockPaymentProvider } from './index.js';

describe('payment status transitions', () => {
  it('allows PENDING -> SUCCESS', () => {
    expect(canTransitionPayment('PENDING', 'SUCCESS')).toBe(true);
  });

  it('blocks SUCCESS -> PENDING', () => {
    expect(canTransitionPayment('SUCCESS', 'PENDING')).toBe(false);
  });

  it('allows SUCCESS -> REFUNDED', () => {
    expect(canTransitionPayment('SUCCESS', 'REFUNDED')).toBe(true);
  });
});

describe('MockPaymentProvider', () => {
  it('creates and simulates payment success', async () => {
    const provider = new MockPaymentProvider();
    const created = await provider.createPayment({
      amountCents: 100,
      currency: 'USD',
      method: 'mobile_money',
      idempotencyKey: 'test-1',
    });
    expect(created.status).toBe('PENDING');
    await provider.simulateSuccess(created.providerPaymentId);
    const status = await provider.getPaymentStatus(created.providerPaymentId);
    expect(status.status).toBe('SUCCESS');
  });

  it('verifies mock webhook idempotently', async () => {
    const provider = new MockPaymentProvider();
    const created = await provider.createPayment({ amountCents: 100, currency: 'USD' });
    const body = JSON.stringify({
      provider: 'mock',
      eventId: 'evt_1',
      eventType: 'payment.updated',
      providerPaymentId: created.providerPaymentId,
      status: 'SUCCESS',
    });
    const first = await provider.verifyWebhook({}, body);
    const second = await provider.verifyWebhook({}, body);
    expect(first.valid).toBe(true);
    expect(second.valid).toBe(true);
    expect(first.eventId).toBe('evt_1');
  });
});
