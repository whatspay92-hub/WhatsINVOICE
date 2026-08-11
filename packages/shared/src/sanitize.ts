const SENSITIVE_KEYS = [
  'password',
  'passwordhash',
  'password_hash',
  'token',
  'accesstoken',
  'access_token',
  'refreshtoken',
  'refresh_token',
  'authorization',
  'apikey',
  'api_key',
  'secret',
  'webhooksecret',
  'webhook_secret',
  'pin',
  'otp',
  'credential',
  'credentials',
  'privatekey',
  'private_key',
  'session',
  'cookie',
];

function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
  return SENSITIVE_KEYS.some((s) => normalized.includes(s.replace(/_/g, '')));
}

export function sanitizeForLogs(value: unknown, depth = 0): unknown {
  if (depth > 8) return '[MaxDepth]';
  if (value == null) return value;
  if (typeof value === 'string') {
    if (value.length > 2000) return `${value.slice(0, 2000)}…[truncated]`;
    return value;
  }
  if (typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    return value.map((v) => sanitizeForLogs(v, depth + 1));
  }

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (isSensitiveKey(k)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = sanitizeForLogs(v, depth + 1);
    }
  }
  return out;
}
