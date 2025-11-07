/**
 * Tests for error classification and handling
 */

import { describe, it, expect } from 'vitest';
import {
  ErrorType,
  AppError,
  ValidationError,
  NotFoundError,
  NetworkError,
  RateLimitError,
  classifyError,
  isRetryableError,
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
  });
});
