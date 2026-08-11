import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import {
  AuthenticationError,
  AuthorizationError,
  RoleName,
  ROLES,
} from '@whatsinvoice/shared';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function createSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export interface AuthContext {
  adminUserId: string;
  email: string;
  roles: RoleName[];
  permissions: string[];
  impersonatingOrganizationId?: string | null;
}

export function hasRole(ctx: AuthContext, role: RoleName): boolean {
  return ctx.roles.includes(role);
}

export function hasPermission(ctx: AuthContext, permission: string): boolean {
  if (ctx.roles.includes('SUPER_ADMIN') || ctx.permissions.includes('admin:all')) {
    return true;
  }
  return ctx.permissions.includes(permission);
}

export function requirePermission(ctx: AuthContext, permission: string): void {
  if (!hasPermission(ctx, permission)) {
    throw new AuthorizationError(`Missing permission: ${permission}`);
  }
}

export function requireRole(ctx: AuthContext, ...roles: RoleName[]): void {
  if (!roles.some((r) => hasRole(ctx, r))) {
    throw new AuthorizationError(`Requires one of roles: ${roles.join(', ')}`);
  }
}

/**
 * Multi-tenant helpers — never trust organization_id from the client.
 * Organization context must come from authenticated session / impersonation.
 */
export function getOrganizationContext(ctx: AuthContext): string | null {
  return ctx.impersonatingOrganizationId ?? null;
}

export function requireOrganizationAccess(
  ctx: AuthContext,
  organizationId: string,
  options?: { allowGlobalAdmin?: boolean },
): void {
  const allowGlobal = options?.allowGlobalAdmin !== false;
  if (allowGlobal && (hasRole(ctx, 'SUPER_ADMIN') || hasRole(ctx, 'ADMIN'))) {
    return;
  }
  if (ctx.impersonatingOrganizationId === organizationId) {
    return;
  }
  throw new AuthorizationError('No access to this organization');
}

export function assertAuthenticated(ctx: AuthContext | null | undefined): asserts ctx is AuthContext {
  if (!ctx) throw new AuthenticationError();
}

export function isRoleName(value: string): value is RoleName {
  return (ROLES as readonly string[]).includes(value);
}

export * from './rbac.js';
