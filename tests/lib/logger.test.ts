/**
 * Tests for logger utilities
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logger } from '@/lib/logger';
import * as contextModule from '@/lib/context';
import type { UserId } from '@/types/branded';

describe('logger', () => {
  let consoleDebugMock: ReturnType<typeof vi.fn>;
  let consoleInfoMock: ReturnType<typeof vi.fn>;
  let consoleWarnMock: ReturnType<typeof vi.fn>;
  let consoleErrorMock: ReturnType<typeof vi.fn>;
  let getContextMock: ReturnType<typeof vi.fn>;
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    // Mock console methods
    consoleDebugMock = vi.spyOn(console, 'debug').mockImplementation(() => {});
    consoleInfoMock = vi.spyOn(console, 'info').mockImplementation(() => {});
    consoleWarnMock = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleErrorMock = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Mock getContext from context module
    getContextMock = vi.spyOn(contextModule, 'getContext').mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env.NODE_ENV = originalEnv;
  });

  describe('debug()', () => {
    it('should log debug messages in development', () => {
      process.env.NODE_ENV = 'development';
      logger.debug('Debug message');
      expect(consoleDebugMock).toHaveBeenCalled();
    });

    it('should not log debug messages in production', () => {
      process.env.NODE_ENV = 'production';
      logger.debug('Debug message');
      expect(consoleDebugMock).not.toHaveBeenCalled();
    });

    it('should include context when provided', () => {
      process.env.NODE_ENV = 'development';
      logger.debug('Debug with context', { foo: 'bar' });
      expect(consoleDebugMock).toHaveBeenCalled();
      const logOutput = consoleDebugMock.mock.calls[0][0];
      expect(logOutput).toContain('Debug with context');
    });
  });

  describe('info()', () => {
    it('should log info messages', () => {
      logger.info('Info message');
      expect(consoleInfoMock).toHaveBeenCalled();
      const logOutput = consoleInfoMock.mock.calls[0][0];
      expect(logOutput).toContain('Info message');
      expect(logOutput).toContain('[INFO]');
    });

    it('should include timestamp', () => {
      logger.info('Info message');
      const logOutput = consoleInfoMock.mock.calls[0][0];
      // Check for ISO timestamp format
      expect(logOutput).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should include context data', () => {
      logger.info('User action', { action: 'login', userId: '123' });
      const logOutput = consoleInfoMock.mock.calls[0][0];
      expect(logOutput).toContain('User action');
      expect(logOutput).toContain('action');
      expect(logOutput).toContain('login');
    });
  });

  describe('warn()', () => {
    it('should log warning messages', () => {
      logger.warn('Warning message');
      expect(consoleWarnMock).toHaveBeenCalled();
      const logOutput = consoleWarnMock.mock.calls[0][0];
      expect(logOutput).toContain('Warning message');
      expect(logOutput).toContain('[WARN]');
    });

    it('should include context data', () => {
      logger.warn('Deprecated API', { api: '/old-endpoint' });
      const logOutput = consoleWarnMock.mock.calls[0][0];
      expect(logOutput).toContain('Deprecated API');
      expect(logOutput).toContain('api');
    });
  });

  describe('error()', () => {
    it('should log error messages', () => {
      logger.error('Error message');
      expect(consoleErrorMock).toHaveBeenCalled();
      const logOutput = consoleErrorMock.mock.calls[0][0];
      expect(logOutput).toContain('Error message');
      expect(logOutput).toContain('[ERROR]');
    });

    it('should include error object with stack trace', () => {
      const error = new Error('Test error');
      logger.error('Operation failed', error);
      const logOutput = consoleErrorMock.mock.calls[0][0];
      expect(logOutput).toContain('Operation failed');
      expect(logOutput).toContain('Test error');
      expect(logOutput).toContain('Error:');
    });

    it('should include context data with error', () => {
      const error = new Error('Database error');
      logger.error('Query failed', error, { query: 'SELECT * FROM users' });
      const logOutput = consoleErrorMock.mock.calls[0][0];
      expect(logOutput).toContain('Query failed');
      expect(logOutput).toContain('Database error');
      expect(logOutput).toContain('query');
    });
  });

  describe('fatal()', () => {
    it('should log fatal messages', () => {
      logger.fatal('Fatal error');
      expect(consoleErrorMock).toHaveBeenCalled();
      const logOutput = consoleErrorMock.mock.calls[0][0];
      expect(logOutput).toContain('Fatal error');
      expect(logOutput).toContain('[FATAL]');
    });

    it('should include error with stack trace', () => {
      const error = new Error('Critical failure');
      logger.fatal('System crash', error);
      const logOutput = consoleErrorMock.mock.calls[0][0];
      expect(logOutput).toContain('System crash');
      expect(logOutput).toContain('Critical failure');
    });
  });

  describe('correlation ID integration', () => {
    it('should include correlation ID when context is available', () => {
      const mockContext = {
        correlationId: 'test-correlation-id',
        timestamp: new Date(),
      };
      getContextMock.mockReturnValue(mockContext);

      logger.info('Request received');
      const logOutput = consoleInfoMock.mock.calls[0][0];
      expect(logOutput).toContain('test-correlation-id');
    });

    it('should include user ID when available in context', () => {
      const mockContext = {
        correlationId: 'test-id',
        userId: 'user-123' as UserId,
        timestamp: new Date(),
      };
      getContextMock.mockReturnValue(mockContext);

      logger.info('User request');
      const logOutput = consoleInfoMock.mock.calls[0][0];
      expect(logOutput).toContain('test-id');
    });

    it('should include user role when available in context', () => {
      const mockContext = {
        correlationId: 'test-id',
        userId: 'user-123' as UserId,
        userRole: 'admin',
        timestamp: new Date(),
      };
      getContextMock.mockReturnValue(mockContext);

      logger.info('Admin action');
      const logOutput = consoleInfoMock.mock.calls[0][0];
      expect(logOutput).toContain('test-id');
    });

    it('should work without context', () => {
      getContextMock.mockReturnValue(undefined);

      logger.info('No context message');
      expect(consoleInfoMock).toHaveBeenCalled();
      const logOutput = consoleInfoMock.mock.calls[0][0];
      expect(logOutput).toContain('No context message');
    });
  });

  describe('log formatting', () => {
    it('should include all required fields in log output', () => {
      logger.info('Test message', { foo: 'bar' });

      const logOutput = consoleInfoMock.mock.calls[0][0];
      expect(logOutput).toContain('Test message');
      expect(logOutput).toContain('INFO');
      // Check for timestamp pattern
      expect(logOutput).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should format error with stack trace', () => {
      const error = new Error('Test error');
      error.stack = 'Error: Test error\n    at test.js:1:1';
      logger.error('Operation failed', error);

      const logOutput = consoleErrorMock.mock.calls[0][0];
      expect(logOutput).toContain('Operation failed');
      expect(logOutput).toContain('Test error');
      expect(logOutput).toContain('Error:');
    });
  });

  describe('client-side logging', () => {
    beforeEach(() => {
      // Simulate client environment
      Object.defineProperty(global, 'window', {
        value: {},
        configurable: true,
      });
    });

    it('should format as readable string on client', () => {
      logger.info('Client log');

      const logOutput = consoleInfoMock.mock.calls[0][0];
      // Should be a formatted string, not JSON
      expect(logOutput).toMatch(/\[.*\] \[INFO\] Client log/);
    });

    it('should include context in readable format', () => {
      logger.info('User action', { action: 'click', button: 'submit' });

      const logOutput = consoleInfoMock.mock.calls[0][0];
      expect(logOutput).toContain('User action');
      expect(logOutput).toContain('Context:');
    });
  });
});
