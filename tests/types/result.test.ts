/**
 * Tests for Result<T> type pattern
 */

import { describe, it, expect } from 'vitest';
import { ok, err, Result } from '@/types/result';

describe('Result<T> Pattern', () => {
  describe('ok()', () => {
    it('should create a successful result', () => {
      const result = ok(42);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toBe(42);
      }
    });

    it('should work with objects', () => {
      const user = { id: '1', name: 'John' };
      const result = ok(user);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toEqual(user);
      }
    });
  });

  describe('err()', () => {
    it('should create an error result', () => {
      const error = new Error('Test error');
      const result = err(error);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toBe(error);
      }
    });

    it('should work with custom error types', () => {
      class CustomError extends Error {
        constructor(message: string, public code: number) {
          super(message);
        }
      }
      const error = new CustomError('Custom error', 404);
      const result = err(error);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toBeInstanceOf(CustomError);
        expect((result.error as CustomError).code).toBe(404);
      }
    });
  });

  describe('type guards', () => {
    it('should correctly narrow types with ok result', () => {
      const result: Result<number> = ok(42);
      if (result.ok) {
        // TypeScript should know result.value is number
        const value: number = result.value;
        expect(value).toBe(42);
      }
    });

    it('should correctly narrow types with error result', () => {
      const result: Result<number> = err(new Error('Test'));
      if (!result.ok) {
        // TypeScript should know result.error is Error
        const error: Error = result.error;
        expect(error.message).toBe('Test');
      }
    });
  });
});
