/**
 * Tests for request context and correlation IDs
 * CRITICAL: This is the backbone of distributed tracing
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateCorrelationId,
  runWithContext,
  getContext,
  getCorrelationId,
  getUserId,
  getUserRole,
  createContext,
  type RequestContext,
} from '@/lib/context';
import type { UserId } from '@/types/branded';

describe('context', () => {
  describe('generateCorrelationId()', () => {
    it('should generate valid UUID v4', () => {
      const id = generateCorrelationId();
      // UUID v4 format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });

    it('should generate unique IDs', () => {
      const ids = new Set();
      for (let i = 0; i < 100; i++) {
        ids.add(generateCorrelationId());
      }
      expect(ids.size).toBe(100);
    });
  });

  describe('runWithContext()', () => {
    it('should execute function with context', () => {
      const context: RequestContext = {
        correlationId: 'test-id',
        timestamp: new Date(),
      };

      const result = runWithContext(context, () => {
        return 'executed';
      });

      expect(result).toBe('executed');
    });

    it('should make context available within execution', () => {
      const context: RequestContext = {
        correlationId: 'test-correlation-id',
        userId: 'user-123' as UserId,
        timestamp: new Date(),
      };

      runWithContext(context, () => {
        const retrievedContext = getContext();
        expect(retrievedContext?.correlationId).toBe('test-correlation-id');
        expect(retrievedContext?.userId).toBe('user-123');
      });
    });

    it('should isolate contexts between executions', async () => {
      const results: string[] = [];

      const promise1 = Promise.resolve().then(() =>
        runWithContext(
          { correlationId: 'ctx-1', timestamp: new Date() },
          () => {
            return getContext()?.correlationId || 'none';
          }
        )
      );

      const promise2 = Promise.resolve().then(() =>
        runWithContext(
          { correlationId: 'ctx-2', timestamp: new Date() },
          () => {
            return getContext()?.correlationId || 'none';
          }
        )
      );

      const [result1, result2] = await Promise.all([promise1, promise2]);
      expect(result1).toBe('ctx-1');
      expect(result2).toBe('ctx-2');
    });

    it('should handle nested context execution', () => {
      const outerContext: RequestContext = {
        correlationId: 'outer',
        timestamp: new Date(),
      };

      runWithContext(outerContext, () => {
        expect(getContext()?.correlationId).toBe('outer');

        const innerContext: RequestContext = {
          correlationId: 'inner',
          timestamp: new Date(),
        };

        runWithContext(innerContext, () => {
          expect(getContext()?.correlationId).toBe('inner');
        });

        // Should restore outer context
        expect(getContext()?.correlationId).toBe('outer');
      });
    });

    it('should propagate errors while maintaining context', () => {
      const context: RequestContext = {
        correlationId: 'error-test',
        timestamp: new Date(),
      };

      expect(() => {
        runWithContext(context, () => {
          throw new Error('Test error');
        });
      }).toThrow('Test error');
    });
  });

  describe('getContext()', () => {
    it('should return undefined when no context is set', () => {
      expect(getContext()).toBeUndefined();
    });

    it('should return context when running within context', () => {
      const context: RequestContext = {
        correlationId: 'test-id',
        userId: 'user-456' as UserId,
        userRole: 'admin',
        timestamp: new Date(),
        path: '/api/users',
      };

      runWithContext(context, () => {
        const retrieved = getContext();
        expect(retrieved).toBeDefined();
        expect(retrieved?.correlationId).toBe('test-id');
        expect(retrieved?.userId).toBe('user-456');
        expect(retrieved?.userRole).toBe('admin');
        expect(retrieved?.path).toBe('/api/users');
      });
    });
  });

  describe('getCorrelationId()', () => {
    it('should throw when no context is available', () => {
      expect(() => getCorrelationId()).toThrow(
        'No request context available. Ensure runWithContext is used.'
      );
    });

    it('should return correlation ID when context exists', () => {
      const context: RequestContext = {
        correlationId: 'correlation-123',
        timestamp: new Date(),
      };

      runWithContext(context, () => {
        expect(getCorrelationId()).toBe('correlation-123');
      });
    });
  });

  describe('getUserId()', () => {
    it('should return undefined when no context', () => {
      expect(getUserId()).toBeUndefined();
    });

    it('should return undefined when context has no userId', () => {
      runWithContext(
        { correlationId: 'test', timestamp: new Date() },
        () => {
          expect(getUserId()).toBeUndefined();
        }
      );
    });

    it('should return userId when available', () => {
      runWithContext(
        {
          correlationId: 'test',
          userId: 'user-789' as UserId,
          timestamp: new Date(),
        },
        () => {
          expect(getUserId()).toBe('user-789');
        }
      );
    });
  });

  describe('getUserRole()', () => {
    it('should return undefined when no context', () => {
      expect(getUserRole()).toBeUndefined();
    });

    it('should return undefined when context has no userRole', () => {
      runWithContext(
        { correlationId: 'test', timestamp: new Date() },
        () => {
          expect(getUserRole()).toBeUndefined();
        }
      );
    });

    it('should return userRole when available', () => {
      runWithContext(
        {
          correlationId: 'test',
          userRole: 'editor',
          timestamp: new Date(),
        },
        () => {
          expect(getUserRole()).toBe('editor');
        }
      );
    });
  });

  describe('createContext()', () => {
    it('should generate new correlation ID when no headers', () => {
      const context = createContext();
      expect(context.correlationId).toBeDefined();
      expect(context.correlationId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(context.timestamp).toBeInstanceOf(Date);
    });

    it('should use correlation ID from headers if provided', () => {
      const headers = new Headers();
      headers.set('x-correlation-id', 'header-correlation-id');

      const context = createContext(headers);
      expect(context.correlationId).toBe('header-correlation-id');
    });

    it('should include userId and userRole when provided', () => {
      const context = createContext(
        undefined,
        'user-999' as UserId,
        'superadmin',
        '/api/admin'
      );

      expect(context.userId).toBe('user-999');
      expect(context.userRole).toBe('superadmin');
      expect(context.path).toBe('/api/admin');
    });

    it('should create context with all optional fields', () => {
      const headers = new Headers();
      headers.set('x-correlation-id', 'full-context-id');

      const context = createContext(
        headers,
        'user-full' as UserId,
        'admin',
        '/api/test'
      );

      expect(context).toEqual({
        correlationId: 'full-context-id',
        userId: 'user-full',
        userRole: 'admin',
        timestamp: expect.any(Date),
        path: '/api/test',
      });
    });

    it('should handle multiple createContext calls independently', () => {
      const context1 = createContext();
      const context2 = createContext();

      expect(context1.correlationId).not.toBe(context2.correlationId);
      expect(context1.timestamp).not.toBe(context2.timestamp);
    });
  });

  describe('async operations', () => {
    it('should maintain context across async operations', async () => {
      const context: RequestContext = {
        correlationId: 'async-test',
        timestamp: new Date(),
      };

      const result = await runWithContext(context, async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
        return getContext()?.correlationId;
      });

      expect(result).toBe('async-test');
    });

    it('should maintain context across multiple async calls', async () => {
      const context: RequestContext = {
        correlationId: 'multi-async',
        userId: 'async-user' as UserId,
        timestamp: new Date(),
      };

      const result = await runWithContext(context, async () => {
        const id1 = getCorrelationId();
        await new Promise(resolve => setTimeout(resolve, 5));
        const id2 = getCorrelationId();
        await new Promise(resolve => setTimeout(resolve, 5));
        const id3 = getCorrelationId();

        return { id1, id2, id3 };
      });

      expect(result.id1).toBe('multi-async');
      expect(result.id2).toBe('multi-async');
      expect(result.id3).toBe('multi-async');
    });
  });
});
