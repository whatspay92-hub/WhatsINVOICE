import { createPaymentProvider, type PaymentProvider } from '@whatsinvoice/payments';
import { createWhatsAppProvider, type WhatsAppProvider } from '@whatsinvoice/whatsapp';
import {
  createStorageProvider,
  LocalStorageProvider,
  type StorageProvider,
} from '@whatsinvoice/storage';

function envFlag(value: string | undefined, defaultValue = false): boolean {
  if (value === undefined) return defaultValue;
  return value === 'true' || value === '1';
}

let paymentProvider: PaymentProvider | null = null;
let whatsappProvider: WhatsAppProvider | null = null;
let storageProvider: StorageProvider | null = null;

export function getPaymentProvider(): PaymentProvider {
  if (!paymentProvider) {
    paymentProvider = createPaymentProvider({
      enableSimplyPaye: envFlag(process.env.ENABLE_SIMPLYPAYE),
      enableMock: envFlag(process.env.ENABLE_MOCK_PAYMENTS, true),
      simplyPaye:
        process.env.SIMPLYPAYE_BASE_URL &&
        process.env.SIMPLYPAYE_API_KEY &&
        process.env.SIMPLYPAYE_SECRET
          ? {
              baseUrl: process.env.SIMPLYPAYE_BASE_URL,
              apiKey: process.env.SIMPLYPAYE_API_KEY,
              secret: process.env.SIMPLYPAYE_SECRET,
              webhookSecret: process.env.SIMPLYPAYE_WEBHOOK_SECRET ?? '',
              merchantId: process.env.SIMPLYPAYE_MERCHANT_ID ?? '',
            }
          : undefined,
    });
  }
  return paymentProvider;
}

export function getWhatsAppProvider(): WhatsAppProvider {
  if (!whatsappProvider) {
    whatsappProvider = createWhatsAppProvider({
      enableGowa: envFlag(process.env.ENABLE_GOWA),
      enableMock: envFlag(process.env.ENABLE_MOCK_WHATSAPP, true),
      gowaBaseUrl: process.env.GOWA_BASE_URL,
      gowaApiKey: process.env.GOWA_API_KEY,
    });
  }
  return whatsappProvider;
}

export function getStorageProvider(): StorageProvider {
  if (!storageProvider) {
    storageProvider = createStorageProvider({
      endpoint: process.env.STORAGE_ENDPOINT,
      bucket: process.env.STORAGE_BUCKET ?? 'whatsinvoice',
      accessKey: process.env.STORAGE_ACCESS_KEY,
      secretKey: process.env.STORAGE_SECRET_KEY,
      region: process.env.STORAGE_REGION ?? 'auto',
      forcePathStyle: envFlag(process.env.STORAGE_FORCE_PATH_STYLE, true),
      localPath: process.env.STORAGE_LOCAL_PATH ?? './storage-data',
      signingSecret: process.env.NEXTAUTH_SECRET ?? 'dev-signing-secret-min-32-chars!!',
      publicBaseUrl: process.env.APP_URL ?? 'http://localhost:3000',
    });
  }
  return storageProvider;
}

export function getLocalStorageProvider(): LocalStorageProvider | null {
  const provider = getStorageProvider();
  return provider instanceof LocalStorageProvider ? provider : null;
}
