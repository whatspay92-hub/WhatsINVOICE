import { jsonOk, withRequestId } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-session';

export const GET = withRequestId(async (requestId) => {
  const auth = await getAuthContext();
  if (!auth) {
    return jsonOk({ authenticated: false }, { requestId });
  }

  return jsonOk(
    {
      authenticated: true,
      email: auth.email,
      roles: auth.roles,
      impersonatingOrganizationId: auth.impersonatingOrganizationId,
    },
    { requestId },
  );
});
