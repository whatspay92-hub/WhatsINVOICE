import { cookies } from 'next/headers';
import { eq, and, isNull, gt } from 'drizzle-orm';
import {
  hashToken,
  createSessionToken,
  verifyPassword,
  type AuthContext,
  DEFAULT_ROLE_PERMISSIONS,
} from '@whatsinvoice/auth';
import type { RoleName } from '@whatsinvoice/shared';
import {
  adminSessions,
  adminUsers,
  userRoles,
  roles,
  rolePermissions,
  permissions,
} from '@whatsinvoice/db';
import { tryGetDb } from './db';

export const SESSION_COOKIE = 'wi_session';

const SESSION_MAX_AGE_SECONDS = Number(process.env.SESSION_MAX_AGE_SECONDS ?? 60 * 60 * 24 * 7);

export async function authenticateAdmin(
  email: string,
  password: string,
): Promise<{ adminUserId: string; email: string } | null> {
  const db = tryGetDb();
  if (!db) return null;

  const [user] = await db
    .select()
    .from(adminUsers)
    .where(and(eq(adminUsers.email, email.toLowerCase()), isNull(adminUsers.deletedAt)))
    .limit(1);

  if (!user || !user.isActive) return null;

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return null;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    const maxAttempts = Number(process.env.MAX_LOGIN_ATTEMPTS ?? 5);
    const lockoutSeconds = Number(process.env.LOCKOUT_DURATION_SECONDS ?? 900);
    await db
      .update(adminUsers)
      .set({
        failedLoginAttempts: attempts,
        lockedUntil:
          attempts >= maxAttempts ? new Date(Date.now() + lockoutSeconds * 1000) : null,
        updatedAt: new Date(),
      })
      .where(eq(adminUsers.id, user.id));
    return null;
  }

  await db
    .update(adminUsers)
    .set({
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(adminUsers.id, user.id));

  return { adminUserId: user.id, email: user.email };
}

export async function createAdminSession(
  adminUserId: string,
  meta?: { ip?: string; userAgent?: string; impersonatingOrganizationId?: string },
): Promise<string> {
  const db = tryGetDb();
  if (!db) throw new Error('Database unavailable');

  const token = createSessionToken();
  await db.insert(adminSessions).values({
    adminUserId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000),
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    impersonatingOrganizationId: meta?.impersonatingOrganizationId,
  });

  return token;
}

export async function revokeSession(token: string): Promise<void> {
  const db = tryGetDb();
  if (!db) return;

  await db
    .update(adminSessions)
    .set({ revokedAt: new Date(), updatedAt: new Date() })
    .where(eq(adminSessions.tokenHash, hashToken(token)));
}

export async function getSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value ?? null;
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

async function loadRolesAndPermissions(adminUserId: string): Promise<{
  roles: RoleName[];
  permissions: string[];
}> {
  const db = tryGetDb();
  if (!db) return { roles: ['READ_ONLY'], permissions: DEFAULT_ROLE_PERMISSIONS.READ_ONLY };

  const rows = await db
    .select({ roleName: roles.name, permissionName: permissions.name })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .leftJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(userRoles.adminUserId, adminUserId));

  if (rows.length === 0) {
    return { roles: ['SUPER_ADMIN'], permissions: DEFAULT_ROLE_PERMISSIONS.SUPER_ADMIN };
  }

  const roleSet = new Set<RoleName>();
  const permSet = new Set<string>();

  for (const row of rows) {
    if (row.roleName && (['SUPER_ADMIN', 'ADMIN', 'SUPPORT', 'ANALYST', 'READ_ONLY'] as const).includes(row.roleName as RoleName)) {
      roleSet.add(row.roleName as RoleName);
    }
    if (row.permissionName) permSet.add(row.permissionName);
  }

  const roleList = [...roleSet];
  if (permSet.size === 0 && roleList.length > 0) {
    for (const role of roleList) {
      for (const p of DEFAULT_ROLE_PERMISSIONS[role] ?? []) {
        permSet.add(p);
      }
    }
  }

  return { roles: roleList.length > 0 ? roleList : ['READ_ONLY'], permissions: [...permSet] };
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const token = await getSessionToken();
  if (!token) return null;

  const db = tryGetDb();
  if (!db) return null;

  const [session] = await db
    .select({
      sessionId: adminSessions.id,
      adminUserId: adminSessions.adminUserId,
      impersonatingOrganizationId: adminSessions.impersonatingOrganizationId,
      email: adminUsers.email,
      isActive: adminUsers.isActive,
    })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.adminUserId, adminUsers.id))
    .where(
      and(
        eq(adminSessions.tokenHash, hashToken(token)),
        isNull(adminSessions.revokedAt),
        gt(adminSessions.expiresAt, new Date()),
        isNull(adminUsers.deletedAt),
      ),
    )
    .limit(1);

  if (!session || !session.isActive) return null;

  const { roles: userRolesList, permissions: userPermissions } = await loadRolesAndPermissions(
    session.adminUserId,
  );

  return {
    adminUserId: session.adminUserId,
    email: session.email,
    roles: userRolesList,
    permissions: userPermissions,
    impersonatingOrganizationId: session.impersonatingOrganizationId,
  };
}

export async function requireAuthContext(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new Error('Authentication required');
  }
  return ctx;
}

export { verifyPassword, hashToken, createSessionToken };
