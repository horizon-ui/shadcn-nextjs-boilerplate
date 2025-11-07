/**
 * Tests for Result<T> type pattern
 */

import { describe, it, expect } from 'vitest';
import {
  ok,
  err,
  Result,
  isOk,
  isErr,
  map,
  mapErr,
  andThen,
  unwrap,
  unwrapOr,
  match,
} from '@/types/result';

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

  describe('isOk()', () => {
    it('should return true for successful result', () => {
      const result = ok(42);
      expect(isOk(result)).toBe(true);
    });

    it('should return false for error result', () => {
      const result = err(new Error('Test'));
      expect(isOk(result)).toBe(false);
    });

    it('should narrow types correctly', () => {
      const result: Result<number> = ok(42);
      if (isOk(result)) {
        expect(result.value).toBe(42);
      }
    });
  });

  describe('isErr()', () => {
    it('should return true for error result', () => {
      const result = err(new Error('Test'));
      expect(isErr(result)).toBe(true);
    });

    it('should return false for successful result', () => {
      const result = ok(42);
      expect(isErr(result)).toBe(false);
    });

    it('should narrow types correctly', () => {
      const result: Result<number> = err(new Error('Test'));
      if (isErr(result)) {
        expect(result.error.message).toBe('Test');
      }
    });
  });

  describe('map()', () => {
    it('should transform successful result value', () => {
      const result = ok(5);
      const mapped = map(result, (x) => x * 2);
      expect(isOk(mapped)).toBe(true);
      if (isOk(mapped)) {
        expect(mapped.value).toBe(10);
      }
    });

    it('should not transform error result', () => {
      const error = new Error('Test');
      const result = err(error);
      const mapped = map(result, (x) => x * 2);
      expect(isErr(mapped)).toBe(true);
      if (isErr(mapped)) {
        expect(mapped.error).toBe(error);
      }
    });

    it('should work with type transformations', () => {
      const result = ok(42);
      const mapped = map(result, (x) => `Number: ${x}`);
      expect(isOk(mapped)).toBe(true);
      if (isOk(mapped)) {
        expect(mapped.value).toBe('Number: 42');
      }
    });
  });

  describe('mapErr()', () => {
    it('should transform error result', () => {
      const result = err(new Error('Original'));
      const mapped = mapErr(result, (e) => new Error(`Wrapped: ${e.message}`));
      expect(isErr(mapped)).toBe(true);
      if (isErr(mapped)) {
        expect(mapped.error.message).toBe('Wrapped: Original');
      }
    });

    it('should not transform successful result', () => {
      const result = ok(42);
      const mapped = mapErr(result, (e) => new Error(`Wrapped: ${e}`));
      expect(isOk(mapped)).toBe(true);
      if (isOk(mapped)) {
        expect(mapped.value).toBe(42);
      }
    });

    it('should work with error type transformations', () => {
      const result = err('string error');
      const mapped = mapErr(result, (msg) => new Error(msg));
      expect(isErr(mapped)).toBe(true);
      if (isErr(mapped)) {
        expect(mapped.error).toBeInstanceOf(Error);
        expect(mapped.error.message).toBe('string error');
      }
    });
  });

  describe('andThen()', () => {
    it('should chain successful operations', () => {
      const result = ok(5);
      const chained = andThen(result, (x) => ok(x * 2));
      expect(isOk(chained)).toBe(true);
      if (isOk(chained)) {
        expect(chained.value).toBe(10);
      }
    });

    it('should propagate errors from first result', () => {
      const error = new Error('First error');
      const result = err(error);
      const chained = andThen(result, (x) => ok(x * 2));
      expect(isErr(chained)).toBe(true);
      if (isErr(chained)) {
        expect(chained.error).toBe(error);
      }
    });

    it('should propagate errors from chained operation', () => {
      const result = ok(5);
      const chained = andThen(result, () => err(new Error('Chained error')));
      expect(isErr(chained)).toBe(true);
      if (isErr(chained)) {
        expect(chained.error.message).toBe('Chained error');
      }
    });

    it('should allow complex chaining', () => {
      const result = ok(10);
      const final = andThen(
        andThen(result, (x) => ok(x / 2)),
        (x) => ok(`Result: ${x}`)
      );
      expect(isOk(final)).toBe(true);
      if (isOk(final)) {
        expect(final.value).toBe('Result: 5');
      }
    });
  });

  describe('unwrap()', () => {
    it('should return value for successful result', () => {
      const result = ok(42);
      expect(unwrap(result)).toBe(42);
    });

    it('should throw error for error result', () => {
      const error = new Error('Test error');
      const result = err(error);
      expect(() => unwrap(result)).toThrow('Test error');
    });

    it('should work with complex types', () => {
      const user = { id: '1', name: 'John' };
      const result = ok(user);
      expect(unwrap(result)).toEqual(user);
    });
  });

  describe('unwrapOr()', () => {
    it('should return value for successful result', () => {
      const result = ok(42);
      expect(unwrapOr(result, 0)).toBe(42);
    });

    it('should return default for error result', () => {
      const result = err(new Error('Test'));
      expect(unwrapOr(result, 0)).toBe(0);
    });

    it('should work with complex default values', () => {
      const defaultUser = { id: '0', name: 'Guest' };
      const result: Result<{ id: string; name: string }> = err(
        new Error('Not found')
      );
      expect(unwrapOr(result, defaultUser)).toEqual(defaultUser);
    });
  });

  describe('match()', () => {
    it('should execute ok handler for successful result', () => {
      const result = ok(42);
      const output = match(result, {
        ok: (value) => `Success: ${value}`,
        err: (error) => `Error: ${error.message}`,
      });
      expect(output).toBe('Success: 42');
    });

    it('should execute err handler for error result', () => {
      const result = err(new Error('Failed'));
      const output = match(result, {
        ok: (value) => `Success: ${value}`,
        err: (error) => `Error: ${error.message}`,
      });
      expect(output).toBe('Error: Failed');
    });

    it('should work with type transformations', () => {
      const result: Result<number> = ok(100);
      const output = match(result, {
        ok: (value) => value * 2,
        err: () => 0,
      });
      expect(output).toBe(200);
    });

    it('should work with different return types', () => {
      const result: Result<string> = err(new Error('Not found'));
      const output = match(result, {
        ok: (value) => ({ success: true, data: value }),
        err: (error) => ({ success: false, error: error.message }),
      });
      expect(output).toEqual({ success: false, error: 'Not found' });
    });
  });
});
