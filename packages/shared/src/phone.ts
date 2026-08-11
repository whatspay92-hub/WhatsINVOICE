import { ValidationError } from './errors.js';

/**
 * Normalize phone numbers to E.164 where possible.
 * Accepts numbers with or without leading +, strips spaces/dashes.
 */
export function normalizePhone(input: string, defaultCountryCode = '243'): string {
  const raw = input.trim();
  if (!raw) {
    throw new ValidationError('Phone number is required');
  }

  let digits = raw.replace(/[^\d+]/g, '');

  if (digits.startsWith('00')) {
    digits = `+${digits.slice(2)}`;
  }

  if (!digits.startsWith('+')) {
    // Local format starting with 0
    if (digits.startsWith('0')) {
      digits = `+${defaultCountryCode}${digits.slice(1)}`;
    } else {
      digits = `+${digits}`;
    }
  }

  const e164 = digits.replace(/[^\d+]/g, '');
  const withoutPlus = e164.slice(1);

  if (!/^\d{8,15}$/.test(withoutPlus)) {
    throw new ValidationError('Invalid phone number format', { input });
  }

  return `+${withoutPlus}`;
}

export function maskPhone(phone: string): string {
  if (phone.length < 6) return '****';
  return `${phone.slice(0, 4)}****${phone.slice(-3)}`;
}

/** Infer ISO country code from E.164 prefix (best-effort, not GPS). */
export function inferCountryFromPhone(phone: string): string | null {
  const map: Record<string, string> = {
    '243': 'CD',
    '242': 'CG',
    '225': 'CI',
    '221': 'SN',
    '237': 'CM',
    '234': 'NG',
    '254': 'KE',
    '256': 'UG',
    '250': 'RW',
    '233': 'GH',
    '27': 'ZA',
    '33': 'FR',
    '1': 'US',
  };

  const digits = phone.replace(/\D/g, '');
  const sorted = Object.keys(map).sort((a, b) => b.length - a.length);
  for (const prefix of sorted) {
    if (digits.startsWith(prefix)) {
      return map[prefix] ?? null;
    }
  }
  return null;
}
