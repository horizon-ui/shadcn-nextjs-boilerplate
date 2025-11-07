/**
 * Authentication Utilities
 * Helper functions for NextAuth.js integration
 */

import { auth } from '@/auth.config';
import { redirect } from 'next/navigation';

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
 * Check if user has permission
 * Integrate with your RBAC system
 */
export async function checkPermission(permission: string): Promise<boolean> {
  const session = await getSession();

  if (!session) {
    return false;
  }

  // TODO: Integrate with lib/rbac.ts
  // const rbac = new RBAC();
  // return rbac.can(session.user.role, permission);

  // Placeholder implementation
  if (session.user.role === 'admin') {
    return true;
  }

  // Add your permission logic here
  return false;
}
