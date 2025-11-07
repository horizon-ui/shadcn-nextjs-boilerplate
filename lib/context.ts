/**
 * Request context for correlation IDs and user info
 * Following AGENTS_BACKEND.yaml principles
 *
 * @see AGENTS_BACKEND.yaml - principles.correlationid_everywhere
 */

import { AsyncLocalStorage } from 'async_hooks';
import { UserId } from '@/types/branded';

export interface RequestContext {
  correlationId: string;
  userId?: UserId;
  userRole?: string;
  timestamp: Date;
  path?: string;
}

// AsyncLocalStorage for maintaining context across async operations
const asyncLocalStorage = new AsyncLocalStorage<RequestContext>();

/**
 * Generate a correlation ID using native crypto.randomUUID()
 */
export function generateCorrelationId(): string {
  // Use native Node.js crypto.randomUUID() for better uniqueness
  return crypto.randomUUID();
}

/**
 * Run a function with request context
 */
export function runWithContext<T>(
  context: RequestContext,
  fn: () => T
): T {
  return asyncLocalStorage.run(context, fn);
}

/**
 * Get current request context
 */
export function getContext(): RequestContext | undefined {
  return asyncLocalStorage.getStore();
}

/**
 * Get correlation ID from current context
 * Throws if no context is available
 */
export function getCorrelationId(): string {
  const context = getContext();
  if (!context) {
    throw new Error('No request context available. Ensure runWithContext is used.');
  }
  return context.correlationId;
}

/**
 * Get user ID from current context
 */
export function getUserId(): UserId | undefined {
  const context = getContext();
  return context?.userId;
}

/**
 * Get user role from current context
 */
export function getUserRole(): string | undefined {
  const context = getContext();
  return context?.userRole;
}

/**
 * Create initial context from headers or generate new
 */
export function createContext(
  headers?: Headers,
  userId?: UserId,
  userRole?: string,
  path?: string
): RequestContext {
  const correlationId =
    headers?.get('x-correlation-id') ||
    generateCorrelationId();

  return {
    correlationId,
    userId,
    userRole,
    timestamp: new Date(),
    path,
  };
}
