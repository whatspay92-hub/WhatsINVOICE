import { describe, expect, it } from 'vitest';
import { ConversationStateMachine } from './state-machine.js';

describe('ConversationStateMachine', () => {
  const sm = new ConversationStateMachine();

  it('starts onboarding from NEW', () => {
    const result = sm.transition({
      state: 'NEW',
      context: {},
      message: { phone: '+243810000000', text: 'bonjour' },
    });
    expect(result.nextState).toBe('WAITING_COMPANY_NAME');
    expect(result.sideEffects[0]?.type).toBe('create_organization');
  });

  it('collects company name then asks trade name', () => {
    const result = sm.transition({
      state: 'WAITING_COMPANY_NAME',
      context: {},
      message: { phone: '+243810000000', text: 'AFRIK Solutions SARL' },
    });
    expect(result.nextState).toBe('WAITING_TRADE_NAME');
    expect(result.context.companyName).toBe('AFRIK Solutions SARL');
  });

  it('creates invoice flow from READY', () => {
    const result = sm.transition({
      state: 'READY',
      context: {},
      message: { phone: '+243810000000', text: '1' },
    });
    expect(result.nextState).toBe('WAITING_CUSTOMER');
  });

  it('confirms invoice preview', () => {
    const amount = sm.transition({
      state: 'WAITING_AMOUNT',
      context: {
        draftCustomer: 'AFRIK Solutions',
        draftDescription: 'Développement site web',
      },
      message: { phone: '+243810000000', text: '850 USD' },
    });
    expect(amount.nextState).toBe('WAITING_CONFIRMATION');
    expect(amount.context.draftAmountCents).toBe(85000);

    const confirm = sm.transition({
      state: 'WAITING_CONFIRMATION',
      context: amount.context,
      message: { phone: '+243810000000', buttonId: 'confirm_invoice' },
    });
    expect(confirm.nextState).toBe('GENERATING_INVOICE');
    expect(confirm.sideEffects[0]?.type).toBe('create_invoice');
  });

  it('handles unknown input without crashing', () => {
    const result = sm.transition({
      state: 'READY',
      context: {},
      message: { phone: '+243810000000', text: 'xyzzy' },
    });
    expect(result.replies[0]?.body).toContain('pas compris');
  });
});
