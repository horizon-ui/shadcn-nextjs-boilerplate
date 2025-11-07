'use server';

/**
 * User Handler (Server Actions) - HTTP/Validation layer
 * Following AGENTS_BACKEND.yaml three-layer architecture
 *
 * LAYER: Handler
 * RESPONSIBILITIES: Parse HTTP, validate JWT, sanitize inputs with Zod
 * RETURNS: Response (400/401/500)
 * MAY IMPORT: services, middleware, types
 * MUST NOT IMPORT: repository
 *
 * @see AGENTS_BACKEND.yaml - architecture.layers.handler
 */

import { z } from 'zod';
import { Result, ok, err } from '@/types/result';
import { createUserId, UserId } from '@/types/branded';
import { UserService } from '@/services/user.service';
import { ValidationError, getUserErrorMessage } from '@/lib/errors';
import { runWithContext, createContext } from '@/lib/context';
import { logger } from '@/lib/logger';
import { Role } from '@/lib/rbac';

// Input validation schemas
const GetUserInputSchema = z.object({
  userId: z.string().min(1),
});

const UpdateDisplayNameInputSchema = z.object({
  userId: z.string().min(1),
  displayName: z.string().min(1).max(100),
});

const UpdateRoleInputSchema = z.object({
  userId: z.string().min(1),
  role: z.nativeEnum(Role),
});

const CreateUserInputSchema = z.object({
  email: z.string().email(),
  displayName: z.string().min(1).max(100),
  role: z.nativeEnum(Role),
});

/**
 * Get user by ID
 *
 * Handler responsibilities:
 * 1. Validate input with Zod
 * 2. Create request context with correlation ID
 * 3. Call service layer
 * 4. Return user-friendly errors
 */
export async function getUserAction(input: unknown): Promise<Result<{
  id: string;
  email: string;
  displayName: string;
  role: string;
}>> {
  // TODO: Get current user from session (Supabase, NextAuth, etc.)
  const currentUserId = createUserId('current-user-id');
  const currentUserRole = 'user';

  // Create request context with correlation ID
  const context = createContext(
    undefined,
    currentUserId,
    currentUserRole,
    'getUserAction'
  );

  return runWithContext(context, async () => {
    try {
      // 1. Validate input with Zod
      const validation = GetUserInputSchema.safeParse(input);

      if (!validation.success) {
        logger.warn('Invalid input for getUserAction', {
          errors: validation.error.errors,
        });
        return err(new ValidationError(validation.error.errors[0]?.message || 'Invalid input'));
      }

      const { userId } = validation.data;

      logger.info('getUserAction called', { userId });

      // 2. Call service layer
      const service = new UserService();
      const userIdBranded = createUserId(userId);
      const result = await service.getUserById(userIdBranded);

      if (!result.ok) {
        const errorMessage = getUserErrorMessage(result.error);
        logger.error('getUserAction failed', result.error, { userId });
        return err(new Error(errorMessage));
      }

      // 3. Map domain object to response DTO
      const user = result.value;
      return ok({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      });
    } catch (error) {
      logger.error('Unexpected error in getUserAction', error as Error);
      return err(new Error(getUserErrorMessage(error)));
    }
  });
}

/**
 * Update user display name
 */
export async function updateDisplayNameAction(input: unknown): Promise<Result<{
  id: string;
  displayName: string;
}>> {
  // TODO: Get current user from session
  const currentUserId = createUserId('current-user-id');
  const currentUserRole = 'user';

  const context = createContext(
    undefined,
    currentUserId,
    currentUserRole,
    'updateDisplayNameAction'
  );

  return runWithContext(context, async () => {
    try {
      // Validate input
      const validation = UpdateDisplayNameInputSchema.safeParse(input);

      if (!validation.success) {
        logger.warn('Invalid input for updateDisplayNameAction', {
          errors: validation.error.errors,
        });
        return err(new ValidationError(validation.error.errors[0]?.message || 'Invalid input'));
      }

      const { userId, displayName } = validation.data;

      logger.info('updateDisplayNameAction called', { userId });

      // Call service
      const service = new UserService();
      const result = await service.updateDisplayName(
        createUserId(userId),
        displayName,
        currentUserId
      );

      if (!result.ok) {
        const errorMessage = getUserErrorMessage(result.error);
        logger.error('updateDisplayNameAction failed', result.error, { userId });
        return err(new Error(errorMessage));
      }

      // Return response DTO
      const user = result.value;
      return ok({
        id: user.id,
        displayName: user.displayName,
      });
    } catch (error) {
      logger.error('Unexpected error in updateDisplayNameAction', error as Error);
      return err(new Error(getUserErrorMessage(error)));
    }
  });
}

/**
 * Update user role (admin only)
 */
export async function updateUserRoleAction(input: unknown): Promise<Result<{
  id: string;
  role: string;
}>> {
  // TODO: Get current user from session - must be admin
  const currentUserId = createUserId('admin-user-id');
  const currentUserRole = 'admin';

  const context = createContext(
    undefined,
    currentUserId,
    currentUserRole,
    'updateUserRoleAction'
  );

  return runWithContext(context, async () => {
    try {
      // Validate input
      const validation = UpdateRoleInputSchema.safeParse(input);

      if (!validation.success) {
        logger.warn('Invalid input for updateUserRoleAction', {
          errors: validation.error.errors,
        });
        return err(new ValidationError(validation.error.errors[0]?.message || 'Invalid input'));
      }

      const { userId, role } = validation.data;

      logger.warn('updateUserRoleAction called (security-critical)', {
        userId,
        newRole: role,
      });

      // Call service
      const service = new UserService();
      const result = await service.updateUserRole(
        createUserId(userId),
        role
      );

      if (!result.ok) {
        const errorMessage = getUserErrorMessage(result.error);
        logger.error('updateUserRoleAction failed', result.error, { userId });
        return err(new Error(errorMessage));
      }

      // Return response DTO
      const user = result.value;
      return ok({
        id: user.id,
        role: user.role,
      });
    } catch (error) {
      logger.error('Unexpected error in updateUserRoleAction', error as Error);
      return err(new Error(getUserErrorMessage(error)));
    }
  });
}

/**
 * Create new user (admin only)
 */
export async function createUserAction(input: unknown): Promise<Result<{
  id: string;
  email: string;
  displayName: string;
  role: string;
}>> {
  // TODO: Get current user from session - must be admin
  const currentUserId = createUserId('admin-user-id');
  const currentUserRole = 'admin';

  const context = createContext(
    undefined,
    currentUserId,
    currentUserRole,
    'createUserAction'
  );

  return runWithContext(context, async () => {
    try {
      // Validate input
      const validation = CreateUserInputSchema.safeParse(input);

      if (!validation.success) {
        logger.warn('Invalid input for createUserAction', {
          errors: validation.error.errors,
        });
        return err(new ValidationError(validation.error.errors[0]?.message || 'Invalid input'));
      }

      const { email, displayName, role } = validation.data;

      logger.info('createUserAction called', { email });

      // Call service
      const service = new UserService();
      const result = await service.createUser({
        email,
        displayName,
        role,
      });

      if (!result.ok) {
        const errorMessage = getUserErrorMessage(result.error);
        logger.error('createUserAction failed', result.error, { email });
        return err(new Error(errorMessage));
      }

      // Return response DTO
      const user = result.value;
      return ok({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      });
    } catch (error) {
      logger.error('Unexpected error in createUserAction', error as Error);
      return err(new Error(getUserErrorMessage(error)));
    }
  });
}
