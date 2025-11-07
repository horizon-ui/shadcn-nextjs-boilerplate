/**
 * User Service - Business logic layer
 * Following AGENTS_BACKEND.yaml three-layer architecture
 *
 * LAYER: Service
 * RESPONSIBILITIES: RBAC checks, business logic, orchestration
 * MAY IMPORT: repository, lib, types, utils
 * MUST NOT IMPORT: handlers
 *
 * @see AGENTS_BACKEND.yaml - architecture.layers.service
 */

import { Result, ok, err, andThen } from '@/types/result';
import { UserId } from '@/types/branded';
import { UserRepository, User } from '@/lib/repository/user.repository';
import { requirePermission, Permission, Role } from '@/lib/rbac';
import { NotFoundError, ForbiddenError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { classifyWrite, WriteMode, formatWriteComment } from '@/lib/write-classification';

/**
 * User service for business logic
 */
export class UserService {
  private repository: UserRepository;

  constructor() {
    this.repository = new UserRepository();
  }

  /**
   * Get user by ID
   * Requires USER_READ permission
   */
  async getUserById(id: UserId): Promise<Result<User>> {
    try {
      // RBAC check
      requirePermission(Permission.USER_READ);

      logger.info('Getting user by ID', { userId: id });

      // Fetch from repository
      const result = await this.repository.findById(id);

      if (!result.ok) {
        return result;
      }

      return ok(result.value);
    } catch (error) {
      if (error instanceof ForbiddenError) {
        return err(error);
      }

      logger.error('Error getting user', error as Error, { userId: id });
      return err(error as Error);
    }
  }

  /**
   * Update user display name
   * Requires USER_WRITE permission
   *
   * Business rule: Users can only update their own display name unless they're admin
   */
  async updateDisplayName(
    userId: UserId,
    newDisplayName: string,
    requestingUserId: UserId
  ): Promise<Result<User>> {
    try {
      // RBAC check
      requirePermission(Permission.USER_WRITE);

      // Business logic: Check if user is updating their own profile or is admin
      if (userId !== requestingUserId) {
        requirePermission(Permission.USER_DELETE); // Only admins can modify other users
      }

      logger.info('Updating user display name', {
        userId,
        requestingUserId,
        newDisplayName,
      });

      // Classify write operation
      const writeClassification = classifyWrite('user.displayName');
      logger.debug(formatWriteComment(writeClassification));

      // This is SYNCHRONOUS - user expects instant feedback
      if (writeClassification.mode === WriteMode.SYNCHRONOUS) {
        const result = await this.repository.update(userId, {
          displayName: newDisplayName,
        });

        return result;
      }

      // For async writes, we would enqueue to a job queue
      // For now, just execute synchronously
      return await this.repository.update(userId, {
        displayName: newDisplayName,
      });
    } catch (error) {
      if (error instanceof ForbiddenError) {
        return err(error);
      }

      logger.error('Error updating display name', error as Error, { userId });
      return err(error as Error);
    }
  }

  /**
   * Update user role (security-critical)
   * Requires USER_DELETE permission (admin-only)
   *
   * WRITE: SYNCHRONOUS - Reason: P0 security requirement - affects auth or permissions - Max delay: 0ms
   */
  async updateUserRole(
    userId: UserId,
    newRole: Role
  ): Promise<Result<User>> {
    try {
      // RBAC check - only admins can change roles
      requirePermission(Permission.USER_DELETE);

      logger.warn('Updating user role (security-critical)', {
        userId,
        newRole,
      });

      // Classify write operation
      const writeClassification = classifyWrite('user.role');
      logger.info(formatWriteComment(writeClassification));

      // Security-critical writes are ALWAYS SYNCHRONOUS
      if (writeClassification.mode !== WriteMode.SYNCHRONOUS) {
        logger.error('Write classification mismatch for security-critical field', {
          field: 'user.role',
          expected: WriteMode.SYNCHRONOUS,
          actual: writeClassification.mode,
        });
      }

      // Execute synchronous update
      const result = await this.repository.update(userId, {
        role: newRole,
      });

      if (result.ok) {
        logger.info('User role updated successfully', {
          userId,
          newRole,
        });
      }

      return result;
    } catch (error) {
      if (error instanceof ForbiddenError) {
        return err(error);
      }

      logger.error('Error updating user role', error as Error, { userId });
      return err(error as Error);
    }
  }

  /**
   * Record user login
   * Updates lastLoginAt timestamp asynchronously
   *
   * WRITE: ASYNCHRONOUS - Reason: Timestamp for audit; no user impact - Max delay: 10000ms
   */
  async recordLogin(userId: UserId): Promise<Result<void>> {
    try {
      logger.info('Recording user login', { userId });

      // Classify write operation
      const writeClassification = classifyWrite('user.lastLoginAt');
      logger.debug(formatWriteComment(writeClassification));

      // This could be done asynchronously in a background job
      // For now, execute but don't block on result
      if (writeClassification.mode === WriteMode.ASYNCHRONOUS) {
        // Fire and forget (in production, use a queue)
        this.repository.updateLastLogin(userId).catch((error) => {
          logger.error('Failed to update last login (non-blocking)', error, {
            userId,
          });
        });

        // Return immediately without waiting
        return ok(undefined);
      }

      // If synchronous, wait for completion
      return await this.repository.updateLastLogin(userId);
    } catch (error) {
      logger.error('Error recording login', error as Error, { userId });
      // Non-critical operation, don't fail the request
      return ok(undefined);
    }
  }

  /**
   * Create new user
   * Requires admin permission
   */
  async createUser(data: {
    email: string;
    displayName: string;
    role: Role;
  }): Promise<Result<User>> {
    try {
      // RBAC check - only admins can create users
      requirePermission(Permission.USER_DELETE);

      logger.info('Creating new user', { email: data.email });

      // Business logic: Validate email is not already taken
      const existingResult = await this.repository.findByEmail(data.email);

      if (!existingResult.ok) {
        return err(existingResult.error);
      }

      if (existingResult.value) {
        return err(new Error('Email already exists'));
      }

      // Create user
      return await this.repository.create({
        email: data.email,
        displayName: data.displayName,
        role: data.role,
      });
    } catch (error) {
      if (error instanceof ForbiddenError) {
        return err(error);
      }

      logger.error('Error creating user', error as Error, { email: data.email });
      return err(error as Error);
    }
  }
}
