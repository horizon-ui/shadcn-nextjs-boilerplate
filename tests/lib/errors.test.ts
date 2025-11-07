/**
 * Tests for error classification and handling
 */

import { describe, it, expect, vi } from 'vitest';
import {
  ErrorType,
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  NetworkError,
  TimeoutError,
  RateLimitError,
  DatabaseError,
  classifyError,
  isRetryableError,
  isOperationalError,
  getUserErrorMessage,
  retryWithBackoff,
} from '@/lib/errors';

describe('Error Classification', () => {
  describe('ErrorType', () => {
    it('should have TRANSIENT type', () => {
      expect(ErrorType.TRANSIENT).toBe('TRANSIENT');
    });

    it('should have PERMANENT type', () => {
      expect(ErrorType.PERMANENT).toBe('PERMANENT');
    });

    it('should have UNKNOWN type', () => {
      expect(ErrorType.UNKNOWN).toBe('UNKNOWN');
    });
  });

  describe('AppError', () => {
    it('should create error with all properties', () => {
      const error = new AppError('Test error', 'TEST_ERROR', 400, ErrorType.PERMANENT);
      expect(error.message).toBe('Test error');
      expect(error.code).toBe('TEST_ERROR');
      expect(error.statusCode).toBe(400);
      expect(error.errorType).toBe(ErrorType.PERMANENT);
      expect(error.name).toBe('AppError');
    });
  });

  describe('ValidationError', () => {
    it('should be PERMANENT error', () => {
      const error = new ValidationError('Invalid input');
      expect(error.errorType).toBe(ErrorType.PERMANENT);
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('NotFoundError', () => {
    it('should be PERMANENT error', () => {
      const error = new NotFoundError('Resource not found');
      expect(error.errorType).toBe(ErrorType.PERMANENT);
      expect(error.statusCode).toBe(404);
      expect(error.code).toBe('NOT_FOUND');
    });
  });

  describe('NetworkError', () => {
    it('should be TRANSIENT error', () => {
      const error = new NetworkError('Network failure');
      expect(error.errorType).toBe(ErrorType.TRANSIENT);
      expect(error.statusCode).toBe(503);
      expect(error.code).toBe('NETWORK_ERROR');
    });
  });

  describe('RateLimitError', () => {
    it('should be TRANSIENT error', () => {
      const error = new RateLimitError('Rate limit exceeded', 60);
      expect(error.errorType).toBe(ErrorType.TRANSIENT);
      expect(error.statusCode).toBe(429);
      expect(error.code).toBe('RATE_LIMIT');
      expect(error.retryAfter).toBe(60);
    });
  });

  describe('UnauthorizedError', () => {
    it('should be PERMANENT error with default message', () => {
      const error = new UnauthorizedError();
      expect(error.message).toBe('Unauthorized');
      expect(error.errorType).toBe(ErrorType.PERMANENT);
      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('UNAUTHORIZED');
    });

    it('should accept custom message', () => {
      const error = new UnauthorizedError('Invalid token');
      expect(error.message).toBe('Invalid token');
    });
  });

  describe('ForbiddenError', () => {
    it('should be PERMANENT error with default message', () => {
      const error = new ForbiddenError();
      expect(error.message).toBe('Forbidden');
      expect(error.errorType).toBe(ErrorType.PERMANENT);
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe('FORBIDDEN');
    });

    it('should accept custom message', () => {
      const error = new ForbiddenError('Insufficient permissions');
      expect(error.message).toBe('Insufficient permissions');
    });
  });

  describe('TimeoutError', () => {
    it('should be TRANSIENT error with default message', () => {
      const error = new TimeoutError();
      expect(error.message).toBe('Request timeout');
      expect(error.errorType).toBe(ErrorType.TRANSIENT);
      expect(error.statusCode).toBe(408);
      expect(error.code).toBe('TIMEOUT');
    });

    it('should accept custom message', () => {
      const error = new TimeoutError('Connection timed out after 30s');
      expect(error.message).toBe('Connection timed out after 30s');
    });
  });

  describe('DatabaseError', () => {
    it('should default to UNKNOWN error type', () => {
      const error = new DatabaseError('Query failed');
      expect(error.errorType).toBe(ErrorType.UNKNOWN);
      expect(error.statusCode).toBe(500);
      expect(error.code).toBe('DATABASE_ERROR');
    });

    it('should accept custom error type', () => {
      const error = new DatabaseError('Connection lost', undefined, ErrorType.TRANSIENT);
      expect(error.errorType).toBe(ErrorType.TRANSIENT);
    });

    it('should store original error', () => {
      const originalError = new Error('Connection refused');
      const error = new DatabaseError('DB connection failed', originalError);
      expect(error.originalError).toBe(originalError);
    });
  });

  describe('classifyError', () => {
    it('should classify ValidationError as PERMANENT', () => {
      const error = new ValidationError('Invalid');
      const errorType = classifyError(error);
      expect(errorType).toBe(ErrorType.PERMANENT);
      expect(isRetryableError(error)).toBe(false);
    });

    it('should classify NetworkError as TRANSIENT', () => {
      const error = new NetworkError('Network failed');
      const errorType = classifyError(error);
      expect(errorType).toBe(ErrorType.TRANSIENT);
      expect(isRetryableError(error)).toBe(true);
    });

    it('should classify unknown errors as UNKNOWN', () => {
      const error = new Error('Unknown error');
      const errorType = classifyError(error);
      expect(errorType).toBe(ErrorType.UNKNOWN);
      expect(isRetryableError(error)).toBe(false);
    });

    it('should classify network-like error messages as TRANSIENT', () => {
      const error = new Error('connection timeout');
      const errorType = classifyError(error);
      expect(errorType).toBe(ErrorType.TRANSIENT);
      expect(isRetryableError(error)).toBe(true);
    });

    it('should classify validation-like error messages as PERMANENT', () => {
      const error = new Error('validation failed');
      const errorType = classifyError(error);
      expect(errorType).toBe(ErrorType.PERMANENT);
      expect(isRetryableError(error)).toBe(false);
    });

    it('should detect ECONNREFUSED as TRANSIENT', () => {
      const error = new Error('ECONNREFUSED: Connection refused');
      expect(classifyError(error)).toBe(ErrorType.TRANSIENT);
    });

    it('should detect ENOTFOUND as TRANSIENT', () => {
      const error = new Error('ENOTFOUND: Host not found');
      expect(classifyError(error)).toBe(ErrorType.TRANSIENT);
    });

    it('should detect ECONNRESET as TRANSIENT', () => {
      const error = new Error('ECONNRESET: Connection reset');
      expect(classifyError(error)).toBe(ErrorType.TRANSIENT);
    });
  });

  describe('isOperationalError', () => {
    it('should return true for AppError instances', () => {
      expect(isOperationalError(new AppError('test'))).toBe(true);
      expect(isOperationalError(new ValidationError('test'))).toBe(true);
      expect(isOperationalError(new NetworkError('test'))).toBe(true);
    });

    it('should return false for non-AppError instances', () => {
      expect(isOperationalError(new Error('test'))).toBe(false);
      expect(isOperationalError('string error')).toBe(false);
      expect(isOperationalError(null)).toBe(false);
      expect(isOperationalError(undefined)).toBe(false);
    });
  });

  describe('getUserErrorMessage', () => {
    it('should return custom message for ValidationError', () => {
      const error = new ValidationError('Email is required');
      expect(getUserErrorMessage(error)).toBe('Email is required');
    });

    it('should return custom message for NotFoundError', () => {
      const error = new NotFoundError('User not found');
      expect(getUserErrorMessage(error)).toBe('User not found');
    });

    it('should return generic message for UnauthorizedError', () => {
      const error = new UnauthorizedError();
      expect(getUserErrorMessage(error)).toBe(
        'You need to be logged in to perform this action.'
      );
    });

    it('should return generic message for ForbiddenError', () => {
      const error = new ForbiddenError();
      expect(getUserErrorMessage(error)).toBe(
        'You do not have permission to perform this action.'
      );
    });

    it('should return generic message for NetworkError', () => {
      const error = new NetworkError('Connection failed');
      expect(getUserErrorMessage(error)).toBe(
        'Network error. Please check your connection and try again.'
      );
    });

    it('should return error message for generic AppError', () => {
      const error = new AppError('Custom app error');
      expect(getUserErrorMessage(error)).toBe('Custom app error');
    });

    it('should return generic message for non-operational errors', () => {
      const error = new Error('Internal server error');
      expect(getUserErrorMessage(error)).toBe(
        'An unexpected error occurred. Please try again later.'
      );
    });

    it('should handle non-Error objects', () => {
      expect(getUserErrorMessage('string error')).toBe(
        'An unexpected error occurred. Please try again later.'
      );
      expect(getUserErrorMessage(null)).toBe(
        'An unexpected error occurred. Please try again later.'
      );
    });
  });

  describe('retryWithBackoff', () => {
    it('should succeed on first attempt', async () => {
      const fn = vi.fn().mockResolvedValue('success');
      const result = await retryWithBackoff(fn);
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on transient errors', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new NetworkError('Network error'))
        .mockRejectedValueOnce(new TimeoutError())
        .mockResolvedValue('success');

      const result = await retryWithBackoff(fn, 3, 10);
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should not retry permanent errors', async () => {
      const fn = vi.fn().mockRejectedValue(new ValidationError('Invalid input'));

      await expect(retryWithBackoff(fn, 3, 10)).rejects.toThrow('Invalid input');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should throw after max retries', async () => {
      const error = new NetworkError('Network error');
      const fn = vi.fn().mockRejectedValue(error);

      await expect(retryWithBackoff(fn, 2, 10)).rejects.toThrow('Network error');
      expect(fn).toHaveBeenCalledTimes(3); // Initial + 2 retries
    });

    it('should use exponential backoff', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new TimeoutError())
        .mockRejectedValueOnce(new TimeoutError())
        .mockResolvedValue('success');

      const startTime = Date.now();
      await retryWithBackoff(fn, 2, 50);
      const duration = Date.now() - startTime;

      // Should wait approximately 50ms + 100ms = 150ms
      expect(duration).toBeGreaterThanOrEqual(140);
    });

    it('should respect RateLimitError retryAfter', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new RateLimitError('Rate limited', 1))
        .mockResolvedValue('success');

      const startTime = Date.now();
      await retryWithBackoff(fn, 2, 50);
      const duration = Date.now() - startTime;

      // Should wait at least 1 second (retryAfter)
      expect(duration).toBeGreaterThanOrEqual(950);
    });

    it('should handle non-Error rejections', async () => {
      const fn = vi.fn().mockRejectedValue('string error');

      await expect(retryWithBackoff(fn, 2, 10)).rejects.toBe('string error');
      expect(fn).toHaveBeenCalledTimes(1); // No retry for unknown errors
    });
  });
});
