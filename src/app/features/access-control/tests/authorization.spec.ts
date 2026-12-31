import { describe, expect, it } from 'vitest';
import { Role, User } from '../../../shared/models/types';
import {
  canAssignRole,
  canManageRole,
  canManageUser,
  hasAllPermissions,
  hasPermission,
  isProtectedRole,
  MAX_ROLE_LEVEL,
} from '../authorization';

function createRole(level: number, name = 'Custom Role', permissions: string[] = []): Role {
  return {
    id: `role-${level}`,
    name,
    description: name,
    level,
    permissions: permissions.map((name, index) => ({
      id: `permission-${index}`,
      name,
      description: name,
    })),
  };
}

function createUser(id: string, level: number, permissions: string[] = []): User {
  return {
    id,
    email: `${id}@example.com`,
    first_name: 'Test',
    last_name: 'User',
    phone: null,
    is_active: true,
    role: createRole(level, 'Custom Role', permissions),
  };
}

describe('Authorization', () => {
  describe('hasPermission', () => {
    it('should return false for an unauthenticated user', () => {
      expect(hasPermission(null, 'user.read')).toBe(false);
    });

    it('should return true when the user has the permission', () => {
      const user = createUser('actor', 50, ['user.read']);

      expect(hasPermission(user, 'user.read')).toBe(true);
    });

    it('should return false when the permission is missing', () => {
      const user = createUser('actor', 50, ['user.read']);

      expect(hasPermission(user, 'user.delete')).toBe(false);
    });
  });

  describe('hasAllPermissions', () => {
    it('should return true when all permissions exist', () => {
      const user = createUser('actor', 50, ['user.read', 'user.update']);

      expect(hasAllPermissions(user, ['user.read', 'user.update'])).toBe(true);
    });

    it('should return false when a required permission is missing', () => {
      const user = createUser('actor', 50, ['user.read']);

      expect(hasAllPermissions(user, ['user.read', 'user.update'])).toBe(false);
    });

    it('should return false for an unauthenticated user with required permissions', () => {
      expect(hasAllPermissions(null, ['user.read'])).toBe(false);
    });

    it('should return true when no permissions are required', () => {
      expect(hasAllPermissions(null, [])).toBe(true);
    });
  });

  describe('isProtectedRole', () => {
    it.each(['Admin', 'User'])('should recognize %s as a protected role', (name) => {
      expect(isProtectedRole(createRole(1, name))).toBe(true);
    });

    it('should return false for a custom role', () => {
      expect(isProtectedRole(createRole(50, 'Manager'))).toBe(false);
    });
  });

  describe('canManageUser', () => {
    it('should allow managing a lower-level user', () => {
      const actor = createUser('actor', 80);
      const target = createUser('target', 40);

      expect(canManageUser(actor, target)).toBe(true);
    });

    it('should prevent managing a same-level user', () => {
      const actor = createUser('actor', 50);
      const target = createUser('target', 50);

      expect(canManageUser(actor, target)).toBe(false);
    });

    it('should prevent managing a higher-level user', () => {
      const actor = createUser('actor', 40);
      const target = createUser('target', 80);

      expect(canManageUser(actor, target)).toBe(false);
    });

    it('should allow a maximum-level administrator to manage another administrator', () => {
      const actor = createUser('actor', MAX_ROLE_LEVEL);
      const target = createUser('target', MAX_ROLE_LEVEL);

      expect(canManageUser(actor, target)).toBe(true);
    });

    it('should prevent a user from managing themselves', () => {
      const actor = createUser('actor', 50);

      expect(canManageUser(actor, actor)).toBe(false);
    });

    it('should prevent a maximum-level administrator from managing themselves', () => {
      const actor = createUser('actor', MAX_ROLE_LEVEL);

      expect(canManageUser(actor, actor)).toBe(false);
    });

    it('should prevent self-management across different objects with the same user ID', () => {
      const actor = createUser('actor', MAX_ROLE_LEVEL);
      const target = createUser('actor', MAX_ROLE_LEVEL);

      expect(canManageUser(actor, target)).toBe(false);
    });
  });

  describe('canAssignRole', () => {
    it.each([
      { actorLevel: 80, roleLevel: 40, expected: true },
      { actorLevel: 50, roleLevel: 50, expected: false },
      { actorLevel: 40, roleLevel: 80, expected: false },
      {
        actorLevel: MAX_ROLE_LEVEL,
        roleLevel: MAX_ROLE_LEVEL,
        expected: true,
      },
    ])(
      'should return $expected for actor level $actorLevel and role level $roleLevel',
      ({ actorLevel, roleLevel, expected }) => {
        const actor = createUser('actor', actorLevel);
        const role = createRole(roleLevel);

        expect(canAssignRole(actor, role)).toBe(expected);
      },
    );
  });

  describe('canManageRole', () => {
    it.each([
      { actorLevel: 80, roleLevel: 40, expected: true },
      { actorLevel: 50, roleLevel: 50, expected: false },
      { actorLevel: 40, roleLevel: 80, expected: false },
      {
        actorLevel: MAX_ROLE_LEVEL,
        roleLevel: MAX_ROLE_LEVEL,
        expected: true,
      },
    ])(
      'should return $expected for actor level $actorLevel and role level $roleLevel',
      ({ actorLevel, roleLevel, expected }) => {
        const actor = createUser('actor', actorLevel);
        const role = createRole(roleLevel);

        expect(canManageRole(actor, role)).toBe(expected);
      },
    );
  });
});
