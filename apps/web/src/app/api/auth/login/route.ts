import { z } from 'zod';
import { jsonError, jsonOk, withRequestId } from '@/lib/api';
import {
  authenticateAdmin,
  createAdminSession,
  setSessionCookie,
} from '@/lib/auth-session';
import { writeAuditLog } from '@/lib/audit';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const POST = withRequestId(async (requestId, request) => {
  const body: unknown = await request.json();
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error, requestId);
  }

  const result = await authenticateAdmin(parsed.data.email, parsed.data.password);
  if (!result) {
    return jsonError(new Error('Identifiants invalides'), requestId);
  }

  const ip = request.headers.get('x-forwarded-for') ?? undefined;
  const userAgent = request.headers.get('user-agent') ?? undefined;

  const token = await createAdminSession(result.adminUserId, { ip, userAgent });
  await setSessionCookie(token);

  await writeAuditLog({
    action: 'LOGIN',
    actorType: 'admin',
    actorId: result.adminUserId,
    ip,
    userAgent,
  });

  return jsonOk({ email: result.email }, { requestId });
});
