/**
 * Branded types for type safety with critical string values
 * Following the AGENTS_FRONTEND.machine.yaml manifest
 *
 * @see AGENTS_FRONTEND.machine.yaml - principles.type_safety
 */

/**
 * Brand symbol to create nominal types
 */
declare const brand: unique symbol;

/**
 * Brand<T, B> creates a branded type from base type T with brand B
 */
export type Brand<T, B> = T & { readonly [brand]: B };

/**
 * ImageUrl - Branded type for validated image URLs
 */
export type ImageUrl = Brand<string, 'ImageUrl'>;

/**
 * UserId - Branded type for user identifiers
 */
export type UserId = Brand<string, 'UserId'>;

/**
 * Email - Branded type for validated email addresses
 */
export type Email = Brand<string, 'Email'>;

/**
 * SessionId - Branded type for session identifiers
 */
export type SessionId = Brand<string, 'SessionId'>;

/**
 * ApiKey - Branded type for API keys (should never be on client)
 */
export type ApiKey = Brand<string, 'ApiKey'>;

/**
 * Type guard to validate and create an ImageUrl
 */
export function isImageUrl(value: string): value is ImageUrl {
  // Basic URL validation
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    // Also allow relative paths for local images
    return value.startsWith('/') || value.startsWith('./');
  }
}

/**
 * Creates a branded ImageUrl with validation
 */
export function createImageUrl(value: string): ImageUrl {
  if (!isImageUrl(value)) {
    throw new Error(`Invalid image URL: ${value}`);
  }
  return value as ImageUrl;
}

/**
 * Type guard to validate email format
 */
export function isEmail(value: string): value is Email {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(value);
}

/**
 * Creates a branded Email with validation
 */
export function createEmail(value: string): Email {
  if (!isEmail(value)) {
    throw new Error(`Invalid email: ${value}`);
  }
  return value as Email;
}

/**
 * Type guard to validate UserId format (non-empty string)
 */
export function isUserId(value: string): value is UserId {
  return value.trim().length > 0;
}

/**
 * Creates a branded UserId with validation
 */
export function createUserId(value: string): UserId {
  if (!isUserId(value)) {
    throw new Error('Invalid user ID: must be non-empty string');
  }
  return value as UserId;
}

/**
 * Type guard to validate SessionId format (non-empty string)
 */
export function isSessionId(value: string): value is SessionId {
  return value.trim().length > 0;
}

/**
 * Creates a branded SessionId with validation
 */
export function createSessionId(value: string): SessionId {
  if (!isSessionId(value)) {
    throw new Error('Invalid session ID: must be non-empty string');
  }
  return value as SessionId;
}

/**
 * Utility to unwrap a branded type back to its base type
 */
export function unwrapBrand<T>(value: Brand<T, unknown>): T {
  return value as T;
}
