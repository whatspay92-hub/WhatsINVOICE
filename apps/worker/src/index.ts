import { eq } from 'drizzle-orm';
import { getDb, jobs } from '@whatsinvoice/db';
import { InvoicePdfService } from '@whatsinvoice/invoices';
import { logger } from '@whatsinvoice/logger';
import { buildStorageKey, createStorageProvider } from '@whatsinvoice/storage';
import { createWhatsAppProvider } from '@whatsinvoice/whatsapp';

/**
 * In-process job worker.
 * Queue-agnostic: polls `jobs` table. Swap for Redis/BullMQ later without changing domain.
 */
async function processJob(job: typeof jobs.$inferSelect) {
  const log = logger.child({ service: 'WORKER', correlationId: job.correlationId ?? undefined });
  log.info(`Processing job ${job.type}`, { event: job.type, metadata: { jobId: job.id } });

  switch (job.type) {
    case 'generate_pdf': {
      const svc = new InvoicePdfService();
      const lines = (job.payload.lines as string[]) ?? ['WhatsInvoice PDF'];
      const pdf = await svc.generateSimplePdf(lines);
      const storage = createStorageProvider({
        bucket: process.env.STORAGE_BUCKET ?? 'whatsinvoice',
        region: process.env.STORAGE_REGION ?? 'auto',
        forcePathStyle: true,
        localPath: process.env.STORAGE_LOCAL_PATH ?? './storage-data',
        signingSecret: process.env.NEXTAUTH_SECRET ?? 'dev-secret-change-me-32chars-min!!',
        publicBaseUrl: process.env.APP_URL ?? 'http://localhost:3000',
        endpoint: process.env.STORAGE_ENDPOINT,
        accessKey: process.env.STORAGE_ACCESS_KEY,
        secretKey: process.env.STORAGE_SECRET_KEY,
      });
      const orgId = String(job.payload.organizationId ?? 'system');
      const key = buildStorageKey({
        organizationId: orgId,
        type: 'INVOICE_PDF',
        filename: `${job.payload.invoiceNumber ?? 'invoice'}.pdf`,
      });
      await storage.upload({ key, body: pdf, mimeType: 'application/pdf' });
      return { storageKey: key, size: pdf.length };
    }
    case 'send_whatsapp': {
      const wa = createWhatsAppProvider({
        enableGowa: process.env.ENABLE_GOWA === 'true',
        enableMock: process.env.ENABLE_MOCK_WHATSAPP !== 'false',
        gowaBaseUrl: process.env.GOWA_BASE_URL,
        gowaApiKey: process.env.GOWA_API_KEY,
      });
      await wa.sendText({
        to: String(job.payload.to),
        body: String(job.payload.body),
      });
      return { sent: true };
    }
    case 'send_payment_notification':
    case 'process_payment_webhook':
    case 'retry_failed_webhook':
    case 'subscription_renewal':
    case 'cleanup_assets':
      log.info(`Handled job type ${job.type} (noop/MVP handler)`, { event: job.type });
      return { ok: true };
    default:
      throw new Error(`Unknown job type: ${job.type}`);
  }
}

async function tick() {
  if (!process.env.DATABASE_URL) {
    logger.warn('DATABASE_URL not set — worker idle', { service: 'WORKER' });
    return;
  }

  const db = getDb();
  const now = new Date();
  const pending = await db.query.jobs.findMany({
    where: (j, { eq: e, and, or: o, isNull: n, lte: l }) =>
      and(e(j.status, 'pending'), o(n(j.nextRetryAt), l(j.nextRetryAt, now))),
    orderBy: (j, { asc: a }) => [a(j.createdAt)],
    limit: 5,
  });

  for (const job of pending) {
    await db
      .update(jobs)
      .set({ status: 'processing', attempts: job.attempts + 1, updatedAt: new Date() })
      .where(eq(jobs.id, job.id));

    try {
      const result = await processJob(job);
      await db
        .update(jobs)
        .set({
          status: 'completed',
          processedAt: new Date(),
          payload: { ...job.payload, result },
          updatedAt: new Date(),
        })
        .where(eq(jobs.id, job.id));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      const failed = job.attempts + 1 >= job.maxAttempts;
      const backoffMs = Math.min(60_000, 1000 * 2 ** job.attempts);
      await db
        .update(jobs)
        .set({
          status: failed ? 'failed' : 'pending',
          lastError: message,
          nextRetryAt: failed ? null : new Date(Date.now() + backoffMs),
          updatedAt: new Date(),
        })
        .where(eq(jobs.id, job.id));
      logger.error(`Job failed: ${message}`, {
        service: 'WORKER',
        event: 'job.failed',
        metadata: { jobId: job.id, type: job.type },
      });
    }
  }
}

async function main() {
  logger.info('WhatsInvoice worker started', { service: 'WORKER', event: 'worker.start' });
  for (;;) {
    try {
      await tick();
    } catch (err) {
      logger.error(err instanceof Error ? err.message : 'tick error', { service: 'WORKER' });
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

main();
