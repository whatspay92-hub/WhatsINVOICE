import { auditLogs } from '@whatsinvoice/db';
import type { AuditAction } from '@whatsinvoice/shared';
import { tryGetDb } from './db';

export async function writeAuditLog(input: {
  action: AuditAction;
  actorType: 'admin' | 'user' | 'system' | 'webhook';
  actorId?: string;
  organizationId?: string;
  resourceType?: string;
  resourceId?: string;
  ip?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const db = tryGetDb();
  if (!db) return;

  await db.insert(auditLogs).values({
    action: input.action,
    actorType: input.actorType,
    actorId: input.actorId,
    organizationId: input.organizationId,
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    ip: input.ip,
    userAgent: input.userAgent,
    metadata: input.metadata,
  });
}
