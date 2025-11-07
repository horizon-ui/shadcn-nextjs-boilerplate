/**
 * User Repository - Database access layer
 * Following AGENTS_BACKEND.yaml three-layer architecture
 *
 * LAYER: Repository
 * RESPONSIBILITIES: Database queries only, map to domain objects
 * MAY IMPORT: schemas, types
 * MUST NOT IMPORT: handlers, services
 *
 * @see AGENTS_BACKEND.yaml - architecture.layers.repository
 */

import { Result, ok, err } from '@/types/result';
import { UserId, createUserId } from '@/types/branded';
import { DatabaseError, NotFoundError, ErrorType } from '@/lib/errors';
import { logger } from '@/lib/logger';

/**
 * Domain model for User
 */
export interface User {
  id: UserId;
  email: string;
  displayName: string;
  role: string;
  status: 'active' | 'suspended' | 'deleted';
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

/**
 * User repository for database operations
 */
export class UserRepository {
  /**
   * Find user by ID
   */
  async findById(id: UserId): Promise<Result<User>> {
    try {
      // TODO: Replace with actual database query
      // Example with Prisma:
      // const user = await prisma.user.findUnique({ where: { id } });

      // Simulate database query
      logger.debug('Finding user by ID', { userId: id });

      // Example mock data
      const mockUser: User = {
        id,
        email: 'user@example.com',
        displayName: 'Test User',
        role: 'user',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      return ok(mockUser);
    } catch (error) {
      logger.error('Failed to find user by ID', error as Error, { userId: id });

      // Classify database errors
      const isConnectionError = (error as Error).message.includes('connection');
      const errorType = isConnectionError ? ErrorType.TRANSIENT : ErrorType.UNKNOWN;

      return err(
        new DatabaseError('Failed to find user', error as Error, errorType)
      );
    }
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<Result<User | null>> {
    try {
      logger.debug('Finding user by email', { email });

      // TODO: Replace with actual database query
      // const user = await prisma.user.findUnique({ where: { email } });

      // Return null if not found
      return ok(null);
    } catch (error) {
      logger.error('Failed to find user by email', error as Error, { email });

      const isConnectionError = (error as Error).message.includes('connection');
      const errorType = isConnectionError ? ErrorType.TRANSIENT : ErrorType.UNKNOWN;

      return err(
        new DatabaseError('Failed to find user by email', error as Error, errorType)
      );
    }
  }

  /**
   * Update user
   */
  async update(id: UserId, data: Partial<User>): Promise<Result<User>> {
    try {
      logger.info('Updating user', { userId: id, fields: Object.keys(data) });

      // TODO: Replace with actual database query
      // const user = await prisma.user.update({
      //   where: { id },
      //   data: { ...data, updatedAt: new Date() }
      // });

      // Example mock data
      const updatedUser: User = {
        id,
        email: 'user@example.com',
        displayName: data.displayName || 'Test User',
        role: data.role || 'user',
        status: data.status || 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      return ok(updatedUser);
    } catch (error) {
      logger.error('Failed to update user', error as Error, { userId: id });

      const isConnectionError = (error as Error).message.includes('connection');
      const errorType = isConnectionError ? ErrorType.TRANSIENT : ErrorType.UNKNOWN;

      return err(
        new DatabaseError('Failed to update user', error as Error, errorType)
      );
    }
  }

  /**
   * Update last login timestamp
   * WRITE: ASYNCHRONOUS - Reason: Timestamp for audit; no user impact - Max delay: 10000ms
   */
  async updateLastLogin(id: UserId): Promise<Result<void>> {
    try {
      logger.debug('Updating last login timestamp', { userId: id });

      // TODO: Replace with actual database query
      // await prisma.user.update({
      //   where: { id },
      //   data: { lastLoginAt: new Date() }
      // });

      return ok(undefined);
    } catch (error) {
      logger.error('Failed to update last login', error as Error, { userId: id });

      const isConnectionError = (error as Error).message.includes('connection');
      const errorType = isConnectionError ? ErrorType.TRANSIENT : ErrorType.UNKNOWN;

      return err(
        new DatabaseError('Failed to update last login', error as Error, errorType)
      );
    }
  }

  /**
   * Create user
   */
  async create(data: {
    email: string;
    displayName: string;
    role: string;
  }): Promise<Result<User>> {
    try {
      logger.info('Creating user', { email: data.email });

      // TODO: Replace with actual database query
      // const user = await prisma.user.create({ data });

      // Use native Node.js crypto for UUID generation
      const newUser: User = {
        id: createUserId(crypto.randomUUID()),
        email: data.email,
        displayName: data.displayName,
        role: data.role,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      return ok(newUser);
    } catch (error) {
      logger.error('Failed to create user', error as Error, { email: data.email });

      const isConnectionError = (error as Error).message.includes('connection');
      const errorType = isConnectionError ? ErrorType.TRANSIENT : ErrorType.UNKNOWN;

      return err(
        new DatabaseError('Failed to create user', error as Error, errorType)
      );
    }
  }
}
