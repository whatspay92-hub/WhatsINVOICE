import { jsonOk, withRequestId } from '@/lib/api';
import {
  clearSessionCookie,
  getSessionToken,
  revokeSession,
} from '@/lib/auth-session';
import { writeAuditLog } from '@/lib/audit';
import { getAuthContext } from '@/lib/auth-session';

export const POST = withRequestId(async (requestId, request) => {
  const token = await getSessionToken();
  const auth = await getAuthContext();

  if (token) {
    await revokeSession(token);
  }
  await clearSessionCookie();

  if (auth) {
    await writeAuditLog({
      action: 'LOGOUT',
      actorType: 'admin',
      actorId: auth.adminUserId,
      ip: request.headers.get('x-forwarded-for') ?? undefined,
      userAgent: request.headers.get('user-agent') ?? undefined,
    });
  }

  return jsonOk({ loggedOut: true }, { requestId });
});
