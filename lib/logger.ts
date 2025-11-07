/**
 * Logging utilities
 * Following the AGENTS_FRONTEND.machine.yaml and AGENTS_BACKEND.yaml manifests
 *
 * @see AGENTS_FRONTEND.machine.yaml - error_handling.logging
 * @see AGENTS_BACKEND.yaml - principles.correlationid_everywhere
 */

import { getContext, getCorrelationId } from './context';

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

interface LogContext {
  [key: string]: unknown;
}

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  correlationId?: string;
  userId?: string;
  userRole?: string;
  context?: LogContext;
  error?: Error;
}

/**
 * Logger class for structured logging
 * Server-side: Use pino or similar structured logger
 * Client-side: Console logging with Sentry integration
 */
class Logger {
  private isServer = typeof window === 'undefined';

  private formatMessage(entry: LogEntry): string {
    const { level, message, timestamp, correlationId, userId, userRole, context, error } = entry;

    if (this.isServer) {
      // Server-side: structured JSON logging with correlation ID
      return JSON.stringify({
        level,
        message,
        timestamp,
        correlationId,
        userId,
        userRole,
        ...context,
        ...(error && {
          error: {
            message: error.message,
            stack: error.stack,
            name: error.name,
          },
        }),
      });
    }

    // Client-side: readable format with correlation ID
    let formatted = `[${timestamp}] [${level.toUpperCase()}]`;
    if (correlationId) {
      formatted += ` [${correlationId}]`;
    }
    formatted += ` ${message}`;

    if (context && Object.keys(context).length > 0) {
      formatted += `\nContext: ${JSON.stringify(context, null, 2)}`;
    }
    if (error) {
      formatted += `\nError: ${error.message}\n${error.stack}`;
    }
    return formatted;
  }

  private log(level: LogLevel, message: string, context?: LogContext, error?: Error) {
    // Get correlation ID and user info from context
    const requestContext = getContext();

    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      correlationId: requestContext?.correlationId,
      userId: requestContext?.userId,
      userRole: requestContext?.userRole,
      context,
      error,
    };

    const formatted = this.formatMessage(entry);

    // Log to console
    switch (level) {
      case 'debug':
        console.debug(formatted);
        break;
      case 'info':
        console.info(formatted);
        break;
      case 'warn':
        console.warn(formatted);
        break;
      case 'error':
      case 'fatal':
        console.error(formatted);
        break;
    }

    // Send errors to Sentry in production
    if (process.env.NODE_ENV === 'production' && (level === 'error' || level === 'fatal')) {
      try {
        // Lazy import Sentry to avoid issues in development
        import('@sentry/nextjs').then((Sentry) => {
          Sentry.captureException(error || new Error(message), {
            level: level === 'fatal' ? 'fatal' : 'error',
            contexts: {
              custom: context,
              request: {
                correlationId: requestContext?.correlationId,
                userId: requestContext?.userId,
                userRole: requestContext?.userRole,
              },
            },
            tags: {
              correlationId: requestContext?.correlationId,
            },
          });
        }).catch(() => {
          // Sentry import failed, continue without it
        });
      } catch {
        // Fail silently to avoid breaking the application
      }
    }
  }

  debug(message: string, context?: LogContext) {
    if (process.env.NODE_ENV === 'development') {
      this.log('debug', message, context);
    }
  }

  info(message: string, context?: LogContext) {
    this.log('info', message, context);
  }

  warn(message: string, context?: LogContext) {
    this.log('warn', message, context);
  }

  error(message: string, error?: Error, context?: LogContext) {
    this.log('error', message, context, error);
  }

  fatal(message: string, error?: Error, context?: LogContext) {
    this.log('fatal', message, context, error);
  }
}

// Export singleton instance
export const logger = new Logger();
