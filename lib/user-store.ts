/**
 * User Store (In-Memory)
 * For production: Replace with Cloudflare D1, Supabase, or your database
 *
 * This is a simple implementation for demonstration.
 * In production, migrate to:
 * - Cloudflare D1 (SQLite at edge)
 * - Cloudflare KV (key-value store)
 * - External database (PostgreSQL, MySQL, etc.)
 */

import { hashPassword, verifyPassword } from './password';

export interface User {
  id: string;
  email: string;
  name?: string;
  password?: string; // Hashed password for credentials auth
  image?: string;
  role: string;
  provider: 'credentials' | 'google' | 'github' | 'microsoft';
  createdAt: Date;
  updatedAt: Date;
}

// In-memory user store (replace with database in production)
const users: Map<string, User> = new Map();

/**
 * Create a new user with email/password
 */
export async function createUser(data: {
  email: string;
  password: string;
  name?: string;
  role?: string;
}): Promise<User> {
  // Check if user already exists
  const existing = await findUserByEmail(data.email);
  if (existing) {
    throw new Error('User already exists');
  }

  // Hash password
  const hashedPassword = await hashPassword(data.password);

  const user: User = {
    id: crypto.randomUUID(),
    email: data.email.toLowerCase(),
    name: data.name,
    password: hashedPassword,
    role: data.role || 'user',
    provider: 'credentials',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  users.set(user.id, user);
  return user;
}

/**
 * Find user by email
 */
export async function findUserByEmail(email: string): Promise<User | null> {
  const normalizedEmail = email.toLowerCase();
  for (const user of users.values()) {
    if (user.email === normalizedEmail) {
      return user;
    }
  }
  return null;
}

/**
 * Find user by ID
 */
export async function findUserById(id: string): Promise<User | null> {
  return users.get(id) || null;
}

/**
 * Verify user credentials
 */
export async function verifyUserCredentials(
  email: string,
  password: string
): Promise<User | null> {
  const user = await findUserByEmail(email);

  if (!user || !user.password) {
    return null;
  }

  const isValid = await verifyPassword(password, user.password);
  return isValid ? user : null;
}

/**
 * Update user profile
 */
export async function updateUser(
  id: string,
  data: Partial<Pick<User, 'name' | 'email' | 'image' | 'role'>>
): Promise<User | null> {
  const user = users.get(id);
  if (!user) {
    return null;
  }

  const updated: User = {
    ...user,
    ...data,
    updatedAt: new Date(),
  };

  users.set(id, updated);
  return updated;
}

/**
 * Change user password
 */
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<boolean> {
  const user = users.get(userId);

  if (!user || !user.password) {
    return false;
  }

  // Verify current password
  const isValid = await verifyPassword(currentPassword, user.password);
  if (!isValid) {
    return false;
  }

  // Hash new password
  const hashedPassword = await hashPassword(newPassword);

  user.password = hashedPassword;
  user.updatedAt = new Date();
  users.set(userId, user);

  return true;
}

/**
 * Create or update user from OAuth provider
 */
export async function upsertOAuthUser(data: {
  email: string;
  name?: string;
  image?: string;
  provider: 'google' | 'github' | 'microsoft';
  providerId: string;
}): Promise<User> {
  // Try to find existing user
  let user = await findUserByEmail(data.email);

  if (user) {
    // Update existing user
    user.name = data.name || user.name;
    user.image = data.image || user.image;
    user.updatedAt = new Date();
    users.set(user.id, user);
    return user;
  }

  // Create new user
  user = {
    id: crypto.randomUUID(),
    email: data.email.toLowerCase(),
    name: data.name,
    image: data.image,
    role: 'user',
    provider: data.provider,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  users.set(user.id, user);
  return user;
}

/**
 * Get all users (admin only)
 */
export async function getAllUsers(): Promise<User[]> {
  return Array.from(users.values());
}

/**
 * Delete user
 */
export async function deleteUser(id: string): Promise<boolean> {
  return users.delete(id);
}

// For production migration to D1:
/*
export async function createUser(env: Env, data: ...) {
  const result = await env.DB.prepare(`
    INSERT INTO users (id, email, password, name, role, provider, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    data.email,
    hashedPassword,
    data.name,
    data.role || 'user',
    'credentials',
    new Date().toISOString(),
    new Date().toISOString()
  ).run();

  return result;
}
*/
