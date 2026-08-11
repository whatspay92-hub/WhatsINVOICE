import { describe, expect, it } from 'vitest';
import {
  hasPermission,
  hashPassword,
  verifyPassword,
  requireOrganizationAccess,
  type AuthContext,
} from './index.js';
import { AuthorizationError } from '@whatsinvoice/shared';

describe('password hashing', () => {
  it('hashes and verifies', async () => {
    const hash = await hashPassword('Secret123!');
    expect(await verifyPassword('Secret123!', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });
});

describe('permissions', () => {
  const admin: AuthContext = {
    adminUserId: '1',
    email: 'a@b.c',
    roles: ['ADMIN'],
    permissions: ['invoices:read'],
  };

  it('grants listed permission', () => {
    expect(hasPermission(admin, 'invoices:read')).toBe(true);
  });

  it('denies missing permission', () => {
    expect(hasPermission(admin, 'hard_delete')).toBe(false);
  });

  it('enforces tenant isolation for non-global', () => {
    const support: AuthContext = {
      adminUserId: '2',
      email: 's@b.c',
      roles: ['SUPPORT'],
      permissions: ['impersonate'],
      impersonatingOrganizationId: 'org-a',
    };
    expect(() => requireOrganizationAccess(support, 'org-a', { allowGlobalAdmin: false })).not.toThrow();
    expect(() => requireOrganizationAccess(support, 'org-b', { allowGlobalAdmin: false })).toThrow(
      AuthorizationError,
    );
  });
});
