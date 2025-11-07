/**
 * Error handling utilities
 * Following the AGENTS_FRONTEND.machine.yaml and AGENTS_BACKEND.yaml manifests
 *
 * @see AGENTS_FRONTEND.machine.yaml - error_handling
 * @see AGENTS_BACKEND.yaml - principles.error_by_type
 */

/**
 * Error classification for retry behavior
 */
export enum ErrorType {
  /** Transient errors that should be retried (network, timeout, rate limit) */
  TRANSIENT = 'TRANSIENT',
  /** Permanent errors that should go to DLQ (validation, not found, auth) */
  PERMANENT = 'PERMANENT',
  /** Unknown errors that need investigation */
  UNKNOWN = 'UNKNOWN',
}

/**
 * Base application error class with error classification
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly statusCode?: number,
    public readonly errorType: ErrorType = ErrorType.PERMANENT
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * Validation error - for user input validation failures (PERMANENT - do not retry)
 */
export class ValidationError extends AppError {
  constructor(message: string, public readonly field?: string) {
    super(message, 'VALIDATION_ERROR', 400, ErrorType.PERMANENT);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

/**
 * Not found error - for missing resources (PERMANENT - do not retry)
 */
export class NotFoundError extends AppError {
  constructor(message: string, public readonly resource?: string) {
    super(message, 'NOT_FOUND', 404, ErrorType.PERMANENT);
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

/**
 * Unauthorized error - for authentication failures (PERMANENT - do not retry)
 */
export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 'UNAUTHORIZED', 401, ErrorType.PERMANENT);
    this.name = 'UnauthorizedError';
    Object.setPrototypeOf(this, UnauthorizedError.prototype);
  }
}

/**
 * Forbidden error - for authorization failures (PERMANENT - do not retry)
 */
export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(message, 'FORBIDDEN', 403, ErrorType.PERMANENT);
    this.name = 'ForbiddenError';
    Object.setPrototypeOf(this, ForbiddenError.prototype);
  }
}

/**
 * Network error - for network-related failures (TRANSIENT - should retry)
 */
export class NetworkError extends AppError {
  constructor(message: string, public readonly originalError?: Error) {
    super(message, 'NETWORK_ERROR', 503, ErrorType.TRANSIENT);
    this.name = 'NetworkError';
    Object.setPrototypeOf(this, NetworkError.prototype);
  }
}

/**
 * Timeout error - for timeout failures (TRANSIENT - should retry)
 */
export class TimeoutError extends AppError {
  constructor(message: string = 'Request timeout') {
    super(message, 'TIMEOUT', 408, ErrorType.TRANSIENT);
    this.name = 'TimeoutError';
    Object.setPrototypeOf(this, TimeoutError.prototype);
  }
}

/**
 * Rate limit error - for rate limiting (TRANSIENT - should retry with backoff)
 */
export class RateLimitError extends AppError {
  constructor(message: string = 'Rate limit exceeded', public readonly retryAfter?: number) {
    super(message, 'RATE_LIMIT', 429, ErrorType.TRANSIENT);
    this.name = 'RateLimitError';
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }
}

/**
 * Database error - for database failures (can be TRANSIENT or PERMANENT)
 */
export class DatabaseError extends AppError {
  constructor(
    message: string,
    public readonly originalError?: Error,
    errorType: ErrorType = ErrorType.UNKNOWN
  ) {
    super(message, 'DATABASE_ERROR', 500, errorType);
    this.name = 'DatabaseError';
    Object.setPrototypeOf(this, DatabaseError.prototype);
  }
}

/**
 * Check if an error is an operational error (safe to show to users)
 */
export function isOperationalError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/**
 * Get a user-friendly error message
 */
export function getUserErrorMessage(error: unknown): string {
  if (error instanceof ValidationError) {
    return error.message;
  }

  if (error instanceof NotFoundError) {
    return error.message;
  }

  if (error instanceof UnauthorizedError) {
    return 'You need to be logged in to perform this action.';
  }

  if (error instanceof ForbiddenError) {
    return 'You do not have permission to perform this action.';
  }

  if (error instanceof NetworkError) {
    return 'Network error. Please check your connection and try again.';
  }

  if (error instanceof AppError) {
    return error.message;
  }

  // For programming errors, don't expose details to users
  return 'An unexpected error occurred. Please try again later.';
}

/**
 * Classify error type for retry behavior
 */
export function classifyError(error: unknown): ErrorType {
  if (error instanceof AppError) {
    return error.errorType;
  }

  // Classify common error patterns
  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    // Network/timeout errors are transient
    if (
      message.includes('network') ||
      message.includes('timeout') ||
      message.includes('econnrefused') ||
      message.includes('enotfound') ||
      message.includes('econnreset')
    ) {
      return ErrorType.TRANSIENT;
    }

    // Validation/not found are permanent
    if (
      message.includes('validation') ||
      message.includes('not found') ||
      message.includes('invalid')
    ) {
      return ErrorType.PERMANENT;
    }
  }

  return ErrorType.UNKNOWN;
}

/**
 * Check if error is retryable
 */
export function isRetryableError(error: unknown): boolean {
  const errorType = classifyError(error);
  return errorType === ErrorType.TRANSIENT;
}

/**
 * Retry function with exponential backoff for transient errors
 * Following AGENTS_BACKEND.yaml - principles.error_by_type
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  initialDelay: number = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');

      // Only retry if error is transient
      if (!isRetryableError(error)) {
        throw error;
      }

      // Don't wait after the last attempt
      if (attempt < maxRetries) {
        // Handle rate limit retry-after header
        let delay = initialDelay * Math.pow(2, attempt);
        if (error instanceof RateLimitError && error.retryAfter) {
          delay = Math.max(delay, error.retryAfter * 1000);
        }

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}
