/**
 * Sentry Edge Configuration
 * This configuration is used for Cloudflare Workers/Edge runtime
 */

import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: SENTRY_DSN,

  // Lower sample rate for edge due to higher request volume
  tracesSampleRate: 0.1,

  // Only send errors in production
  enabled: process.env.NODE_ENV === 'production',

  // Set environment
  environment: process.env.ENVIRONMENT || 'production',

  // Edge runtime has limited capabilities
  integrations: [],

  beforeSend(event, hint) {
    // Add correlation ID if available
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
