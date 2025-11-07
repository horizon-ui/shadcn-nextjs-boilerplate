/**
 * Next.js Instrumentation API
 * Runs once when the server starts
 * Perfect for setting up global error handlers
 */

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Server-side instrumentation
    await setupServerInstrumentation();
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    // Edge runtime instrumentation
    await setupEdgeInstrumentation();
  }
}

async function setupServerInstrumentation() {
  const { logger } = await import('./lib/logger');

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
    logger.fatal('Unhandled Promise Rejection', reason instanceof Error ? reason : new Error(String(reason)), {
      reason: String(reason),
      promise: String(promise),
    });
  });

  // Handle uncaught exceptions
  process.on('uncaughtException', (error: Error) => {
    logger.fatal('Uncaught Exception', error, {
      stack: error.stack,
    });

    // Give logger time to send to monitoring service
    setTimeout(() => {
      process.exit(1);
    }, 1000);
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    logger.info('SIGTERM signal received: closing HTTP server');
    // Add cleanup logic here (close DB connections, etc.)
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    logger.info('SIGINT signal received: closing HTTP server');
    // Add cleanup logic here
    process.exit(0);
  });

  logger.info('Server instrumentation initialized');
}

async function setupEdgeInstrumentation() {
  // Edge runtime has limited global error handling
  // Most errors are caught by Next.js error boundaries
  console.log('Edge instrumentation initialized');
}
