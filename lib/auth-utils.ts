/**
 * Authentication Utilities
 * Helper functions for NextAuth.js integration with RBAC
 */

import { auth } from '@/auth.config';
import { redirect } from 'next/navigation';
import { Role, Permission, hasPermission, hasRole } from './rbac';
import { UserId } from '@/types/branded';

/**
 * Get current session or redirect to signin
 * Use in Server Components and Server Actions
 */
export async function getRequiredSession() {
  const session = await auth();

  if (!session) {
    redirect('/dashboard/signin');
  }

  return session;
}

/**
 * Get current session (nullable)
 * Use when session is optional
 */
export async function getSession() {
  return await auth();
}

/**
 * Check if user has required role
 */
export async function requireRole(role: string | string[]) {
  const session = await getRequiredSession();
  const roles = Array.isArray(role) ? role : [role];

  if (!session.user.role || !roles.includes(session.user.role)) {
    redirect('/dashboard');
  }

  return session;
}

/**
 * Check if user is admin
 */
export async function requireAdmin() {
  return await requireRole('admin');
}

/**
 * Get user ID from session
 * Throws if not authenticated
 */
export async function getUserId(): Promise<string> {
  const session = await getRequiredSession();
  return session.user.id;
}

/**
 * Check if user has permission (RBAC integration)
 */
export async function checkPermission(permission: Permission): Promise<boolean> {
  const session = await getSession();

  if (!session || !session.user.role) {
    return false;
  }

  return hasPermission(session.user.role as Role, permission);
}

/**
 * Require specific permission or redirect
 */
export async function requirePermission(permission: Permission) {
  const session = await getRequiredSession();

  if (!session.user.role || !hasPermission(session.user.role as Role, permission)) {
    redirect('/dashboard');
  }

  return session;
}

/**
 * Check if user has any of the required permissions
 */
export async function hasAnyPermission(permissions: Permission[]): Promise<boolean> {
  const session = await getSession();

  if (!session || !session.user.role) {
    return false;
  }

  return permissions.some((permission) =>
    hasPermission(session.user.role as Role, permission)
  );
}

/**
 * Check if user has specific role
 */
export async function checkRole(role: Role): Promise<boolean> {
  const session = await getSession();

  if (!session || !session.user.role) {
    return false;
  }

  return hasRole(role);
}
