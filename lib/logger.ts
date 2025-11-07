/**
 * Logging utilities
 * Following the AGENTS_FRONTEND.machine.yaml manifest
 *
 * @see AGENTS_FRONTEND.machine.yaml - error_handling.logging
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

interface LogContext {
  [key: string]: unknown;
}

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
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
    const { level, message, timestamp, context, error } = entry;

    if (this.isServer) {
      // Server-side: structured JSON logging
      return JSON.stringify({
        level,
        message,
        timestamp,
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

    // Client-side: readable format
    let formatted = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
    if (context && Object.keys(context).length > 0) {
      formatted += `\nContext: ${JSON.stringify(context, null, 2)}`;
    }
    if (error) {
      formatted += `\nError: ${error.message}\n${error.stack}`;
    }
    return formatted;
  }

  private log(level: LogLevel, message: string, context?: LogContext, error?: Error) {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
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

    // TODO: Send to Sentry or other logging service
    // if (level === 'error' || level === 'fatal') {
    //   Sentry.captureException(error || new Error(message), {
    //     level: level === 'fatal' ? 'fatal' : 'error',
    //     contexts: { custom: context },
    //   });
    // }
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
