/**
 * Rate Limiting Utilities
 * Simple in-memory rate limiting for development
 * For production, use Upstash Redis or Cloudflare Workers Rate Limiting API
 *
 * @see https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
 * @see https://upstash.com/docs/redis/sdks/ratelimit-ts/overview
 */

import { RateLimitError } from './errors';

interface RateLimitConfig {
  /**
   * Maximum number of requests
   */
  limit: number;

  /**
   * Time window in seconds
   */
  window: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

// Simple in-memory store (NOT suitable for production with multiple instances)
// In production, use Upstash Redis or Cloudflare KV
const store = new Map<string, RateLimitEntry>();

/**
 * Check if request exceeds rate limit
 * Returns remaining requests and reset time
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
} {
  const now = Date.now();
  const key = `ratelimit:${identifier}`;
  const entry = store.get(key);

  // Clean up expired entries periodically
  if (Math.random() < 0.01) {
    cleanupExpiredEntries();
  }

  if (!entry || entry.resetAt < now) {
    // First request or window expired
    const resetAt = now + config.window * 1000;
    store.set(key, { count: 1, resetAt });

    return {
      success: true,
      limit: config.limit,
      remaining: config.limit - 1,
      reset: resetAt,
    };
  }

  if (entry.count >= config.limit) {
    // Rate limit exceeded
    return {
      success: false,
      limit: config.limit,
      remaining: 0,
      reset: entry.resetAt,
    };
  }

  // Increment count
  entry.count++;
  store.set(key, entry);

  return {
    success: true,
    limit: config.limit,
    remaining: config.limit - entry.count,
    reset: entry.resetAt,
  };
}

/**
 * Rate limit middleware for API routes
 * Usage:
 * ```ts
 * export async function POST(request: Request) {
 *   await rateLimitOrThrow(request, { limit: 10, window: 60 });
 *   // ... rest of handler
 * }
 * ```
 */
export async function rateLimitOrThrow(
  request: Request,
  config: RateLimitConfig
): Promise<void> {
  const identifier = getRateLimitIdentifier(request);
  const result = checkRateLimit(identifier, config);

  if (!result.success) {
    const retryAfter = Math.ceil((result.reset - Date.now()) / 1000);
    throw new RateLimitError(
      `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
      retryAfter
    );
  }
}

/**
 * Get identifier for rate limiting (IP address or user ID)
 */
function getRateLimitIdentifier(request: Request): string {
  // Try to get IP from Cloudflare headers
  const cfConnectingIp = request.headers.get('CF-Connecting-IP');
  if (cfConnectingIp) {
    return cfConnectingIp;
  }

  // Try X-Forwarded-For
  const xForwardedFor = request.headers.get('X-Forwarded-For');
  if (xForwardedFor) {
    return xForwardedFor.split(',')[0].trim();
  }

  // Fallback to X-Real-IP
  const xRealIp = request.headers.get('X-Real-IP');
  if (xRealIp) {
    return xRealIp;
  }

  // Fallback to a default (not ideal)
  return 'unknown';
}

/**
 * Clean up expired entries from memory
 */
function cleanupExpiredEntries() {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt < now) {
      store.delete(key);
    }
  }
}

/**
 * Rate limit response headers helper
 */
export function getRateLimitHeaders(result: {
  limit: number;
  remaining: number;
  reset: number;
}): Record<string, string> {
  return {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(Math.ceil(result.reset / 1000)),
  };
}

// Production-ready rate limiting with Upstash Redis
// Uncomment and configure when using Upstash Redis
/*
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

// Create a rate limiter that allows 10 requests per 10 seconds
export const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "10 s"),
  analytics: true,
  prefix: "@upstash/ratelimit",
});

export async function rateLimitWithUpstash(identifier: string) {
  const { success, limit, remaining, reset } = await ratelimit.limit(identifier);

  if (!success) {
    const retryAfter = Math.ceil((reset - Date.now()) / 1000);
    throw new RateLimitError(
      `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
      retryAfter
    );
  }

  return { limit, remaining, reset };
}
*/
