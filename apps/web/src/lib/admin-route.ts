import { AuthenticationError } from '@whatsinvoice/shared';
import type { AuthContext } from '@whatsinvoice/auth';
import { getAuthContext } from './auth-session';

export async function requireAdminApi(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new AuthenticationError();
  }
  return ctx;
}

export function getOrgFilter(ctx: AuthContext): string | undefined {
  return ctx.impersonatingOrganizationId ?? undefined;
}
