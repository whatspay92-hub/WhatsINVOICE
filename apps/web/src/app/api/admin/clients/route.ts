import { NextResponse } from 'next/server';
import { desc, eq, isNull, and } from 'drizzle-orm';
import { requirePermission } from '@whatsinvoice/auth';
import { jsonOk, withRequestId } from '@/lib/api';
import { requireAdminApi, getOrgFilter } from '@/lib/admin-route';
import { writeAuditLog } from '@/lib/audit';
import { getDb } from '@/lib/db';
import { customers } from '@whatsinvoice/db';

export const GET = withRequestId(async (requestId, request) => {
  const ctx = await requireAdminApi();
  requirePermission(ctx, 'clients:read');

  const url = new URL(request.url);
  const format = url.searchParams.get('format') ?? 'json';
  const orgId = getOrgFilter(ctx);

  const db = getDb();
  const rows = await db
    .select()
    .from(customers)
    .where(
      orgId
        ? and(eq(customers.organizationId, orgId), isNull(customers.deletedAt))
        : isNull(customers.deletedAt),
    )
    .orderBy(desc(customers.createdAt))
    .limit(500);

  if (format === 'csv') {
    await writeAuditLog({
      action: 'EXPORT_DATA',
      actorType: 'admin',
      actorId: ctx.adminUserId,
      metadata: { format: 'csv', resource: 'clients', count: rows.length },
    });

    const header = 'id,name,phone,email,city,country,organizationId\n';
    const csv = rows
      .map(
        (r) =>
          `${r.id},${escapeCsv(r.name)},${escapeCsv(r.phone ?? '')},${escapeCsv(r.email ?? '')},${escapeCsv(r.city ?? '')},${escapeCsv(r.country ?? '')},${r.organizationId}`,
      )
      .join('\n');

    return new NextResponse(header + csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=clients.csv',
      },
    });
  }

  if (format === 'base64') {
    await writeAuditLog({
      action: 'EXPORT_DATA',
      actorType: 'admin',
      actorId: ctx.adminUserId,
      metadata: { format: 'base64', resource: 'clients', count: rows.length },
    });

    const json = JSON.stringify(rows);
    const encoded = Buffer.from(json, 'utf8').toString('base64');
    return jsonOk(
      {
        items: rows,
        encoding: 'base64',
        note: 'Base64 est un encodage, pas un chiffrement. Ne pas utiliser pour protéger des données sensibles.',
        data: encoded,
      },
      { requestId },
    );
  }

  return jsonOk({ items: rows }, { requestId });
});

function escapeCsv(value: string): string {
  if (value.includes(',') || value.includes('"')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
