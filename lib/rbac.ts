/**
 * Role-Based Access Control (RBAC) utilities
 * Following AGENTS_BACKEND.yaml principles
 *
 * @see AGENTS_BACKEND.yaml - architecture.layers.service (check_rbac)
 */

import { ForbiddenError } from './errors';
import { getUserRole } from './context';

/**
 * User roles in the system
 */
export enum Role {
  GUEST = 'guest',
  USER = 'user',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

/**
 * Permissions in the system
 */
export enum Permission {
  // User permissions
  USER_READ = 'user:read',
  USER_WRITE = 'user:write',
  USER_DELETE = 'user:delete',

  // Content permissions
  CONTENT_READ = 'content:read',
  CONTENT_WRITE = 'content:write',
  CONTENT_DELETE = 'content:delete',
  CONTENT_PUBLISH = 'content:publish',

  // Admin permissions
  ADMIN_READ = 'admin:read',
  ADMIN_WRITE = 'admin:write',
  SYSTEM_CONFIG = 'system:config',
}

/**
 * Role hierarchy - higher roles inherit permissions from lower roles
 */
const ROLE_HIERARCHY: Record<Role, Role[]> = {
  [Role.GUEST]: [],
  [Role.USER]: [Role.GUEST],
  [Role.ADMIN]: [Role.USER, Role.GUEST],
  [Role.SUPER_ADMIN]: [Role.ADMIN, Role.USER, Role.GUEST],
};

/**
 * Role to permissions mapping
 */
const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.GUEST]: [Permission.CONTENT_READ],

  [Role.USER]: [
    Permission.USER_READ,
    Permission.USER_WRITE,
    Permission.CONTENT_READ,
    Permission.CONTENT_WRITE,
  ],

  [Role.ADMIN]: [
    Permission.USER_READ,
    Permission.USER_WRITE,
    Permission.USER_DELETE,
    Permission.CONTENT_READ,
    Permission.CONTENT_WRITE,
    Permission.CONTENT_DELETE,
    Permission.CONTENT_PUBLISH,
    Permission.ADMIN_READ,
    Permission.ADMIN_WRITE,
  ],

  [Role.SUPER_ADMIN]: [
    Permission.USER_READ,
    Permission.USER_WRITE,
    Permission.USER_DELETE,
    Permission.CONTENT_READ,
    Permission.CONTENT_WRITE,
    Permission.CONTENT_DELETE,
    Permission.CONTENT_PUBLISH,
    Permission.ADMIN_READ,
    Permission.ADMIN_WRITE,
    Permission.SYSTEM_CONFIG,
  ],
};

/**
 * Get all permissions for a role including inherited permissions
 */
export function getRolePermissions(role: Role): Permission[] {
  const permissions = new Set<Permission>();

  // Add direct permissions
  ROLE_PERMISSIONS[role]?.forEach((p) => permissions.add(p));

  // Add inherited permissions
  const inheritedRoles = ROLE_HIERARCHY[role] || [];
  inheritedRoles.forEach((inheritedRole) => {
    ROLE_PERMISSIONS[inheritedRole]?.forEach((p) => permissions.add(p));
  });

  return Array.from(permissions);
}

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  const permissions = getRolePermissions(role);
  return permissions.includes(permission);
}

/**
 * Check if user has required permission (throws if not)
 */
export function requirePermission(permission: Permission): void {
  const userRole = getUserRole();

  if (!userRole) {
    throw new ForbiddenError('Authentication required');
  }

  if (!hasPermission(userRole as Role, permission)) {
    throw new ForbiddenError(
      `Permission denied: ${permission} required`
    );
  }
}

/**
 * Check if user has any of the required permissions (throws if not)
 */
export function requireAnyPermission(permissions: Permission[]): void {
  const userRole = getUserRole();

  if (!userRole) {
    throw new ForbiddenError('Authentication required');
  }

  const hasAny = permissions.some((permission) =>
    hasPermission(userRole as Role, permission)
  );

  if (!hasAny) {
    throw new ForbiddenError(
      `Permission denied: one of [${permissions.join(', ')}] required`
    );
  }
}

/**
 * Check if user has all of the required permissions (throws if not)
 */
export function requireAllPermissions(permissions: Permission[]): void {
  const userRole = getUserRole();

  if (!userRole) {
    throw new ForbiddenError('Authentication required');
  }

  const missingPermissions = permissions.filter(
    (permission) => !hasPermission(userRole as Role, permission)
  );

  if (missingPermissions.length > 0) {
    throw new ForbiddenError(
      `Permission denied: missing [${missingPermissions.join(', ')}]`
    );
  }
}

/**
 * Check if user has a specific role
 */
export function hasRole(requiredRole: Role): boolean {
  const userRole = getUserRole();
  if (!userRole) return false;

  // Check if user has the exact role or inherits it
  if (userRole === requiredRole) return true;

  const inheritedRoles = ROLE_HIERARCHY[userRole as Role] || [];
  return inheritedRoles.includes(requiredRole);
}

/**
 * Require specific role (throws if not)
 */
export function requireRole(requiredRole: Role): void {
  if (!hasRole(requiredRole)) {
    throw new ForbiddenError(`Role ${requiredRole} required`);
  }
}
