/**
 * Sentry Server Configuration
 * This configuration is used for server-side error tracking
 */

import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: SENTRY_DSN,

  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: 1.0,

  // Only send errors in production
  enabled: process.env.NODE_ENV === 'production',

  // Set environment
  environment: process.env.ENVIRONMENT || 'production',

  // Configure integrations for server-side
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
  ],

  // Filter out noise
  ignoreErrors: [
    // Ignore expected errors
    'ECONNREFUSED',
    'ETIMEDOUT',
  ],

  beforeSend(event, hint) {
    // Add correlation ID to breadcrumbs if available
    const error = hint.originalException;
    if (error && typeof error === 'object' && 'correlationId' in error) {
      event.tags = {
        ...event.tags,
        correlationId: (error as any).correlationId,
      };
    }
    return event;
  },
});
