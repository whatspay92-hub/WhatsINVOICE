import { z } from 'zod';

const boolFromEnv = z
  .string()
  .optional()
  .transform((v) => v === 'true' || v === '1');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'fatal']).default('info'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  APP_URL: z.string().url().default('http://localhost:3000'),
  PAYMENT_URL: z.string().url().default('http://localhost:3000'),
  NEXTAUTH_SECRET: z.string().min(32, 'NEXTAUTH_SECRET must be at least 32 characters'),
  NEXTAUTH_URL: z.string().url().optional(),

  // Feature flags
  ENABLE_GOWA: boolFromEnv.default('false'),
  ENABLE_SIMPLYPAYE: boolFromEnv.default('false'),
  ENABLE_MOBILE_MONEY: boolFromEnv.default('true'),
  ENABLE_GLOBE: boolFromEnv.default('true'),
  ENABLE_BASE64_EXPORT: boolFromEnv.default('true'),
  ENABLE_IMPERSONATION: boolFromEnv.default('true'),
  ENABLE_MOCK_WHATSAPP: boolFromEnv.default('true'),
  ENABLE_MOCK_PAYMENTS: boolFromEnv.default('true'),

  // Subscription
  SUBSCRIPTION_AMOUNT_CENTS: z.coerce.number().int().positive().default(100),
  SUBSCRIPTION_CURRENCY: z.string().default('USD'),
  SUBSCRIPTION_INTERVAL_DAYS: z.coerce.number().int().positive().default(30),

  // GOWA
  GOWA_BASE_URL: z.string().url().optional(),
  GOWA_API_KEY: z.string().optional(),
  GOWA_WEBHOOK_SECRET: z.string().optional(),

  // SimplyPaye
  SIMPLYPAYE_BASE_URL: z.string().url().optional(),
  SIMPLYPAYE_API_KEY: z.string().optional(),
  SIMPLYPAYE_SECRET: z.string().optional(),
  SIMPLYPAYE_WEBHOOK_SECRET: z.string().optional(),
  SIMPLYPAYE_MERCHANT_ID: z.string().optional(),

  // Storage (S3-compatible)
  STORAGE_ENDPOINT: z.string().optional(),
  STORAGE_BUCKET: z.string().default('whatsinvoice'),
  STORAGE_ACCESS_KEY: z.string().optional(),
  STORAGE_SECRET_KEY: z.string().optional(),
  STORAGE_REGION: z.string().default('auto'),
  STORAGE_FORCE_PATH_STYLE: boolFromEnv.default('true'),
  STORAGE_LOCAL_PATH: z.string().default('./storage-data'),

  // Auth
  SESSION_MAX_AGE_SECONDS: z.coerce.number().int().positive().default(60 * 60 * 24 * 7),
  MAX_LOGIN_ATTEMPTS: z.coerce.number().int().positive().default(5),
  LOCKOUT_DURATION_SECONDS: z.coerce.number().int().positive().default(900),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),
});

export type AppConfig = z.infer<typeof envSchema>;

let cached: AppConfig | null = null;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  if (cached && process.env.NODE_ENV !== 'test') {
    return cached;
  }

  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  cached = parsed.data;
  return cached;
}

export function getConfig(): AppConfig {
  if (!cached) {
    return loadConfig();
  }
  return cached;
}

export function resetConfigCache(): void {
  cached = null;
}

export function isFeatureEnabled(
  flag: keyof Pick<
    AppConfig,
    | 'ENABLE_GOWA'
    | 'ENABLE_SIMPLYPAYE'
    | 'ENABLE_MOBILE_MONEY'
    | 'ENABLE_GLOBE'
    | 'ENABLE_BASE64_EXPORT'
    | 'ENABLE_IMPERSONATION'
    | 'ENABLE_MOCK_WHATSAPP'
    | 'ENABLE_MOCK_PAYMENTS'
  >,
): boolean {
  return Boolean(getConfig()[flag]);
}

export { envSchema };
