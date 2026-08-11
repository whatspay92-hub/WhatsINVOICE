import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

export function createId(): string {
  return randomUUID();
}

export function createRequestId(): string {
  return `req_${randomBytes(12).toString('hex')}`;
}

export function createCorrelationId(): string {
  return `corr_${randomBytes(12).toString('hex')}`;
}

export function createIdempotencyKey(prefix = 'idem'): string {
  return `${prefix}_${randomBytes(16).toString('hex')}`;
}

export function createPublicToken(bytes = 24): string {
  return randomBytes(bytes).toString('base64url');
}

export function sha256(input: string | Buffer): string {
  return createHash('sha256').update(input).digest('hex');
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}
