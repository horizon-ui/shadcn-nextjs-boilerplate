/**
 * Sentry Client Configuration
 * This configuration is used for client-side error tracking
 */

import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: SENTRY_DSN,

  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: 1.0,

  // Sample rate for profiling
  profilesSampleRate: 1.0,

  // Only send errors in production
  enabled: process.env.NODE_ENV === 'production',

  // Set environment
  environment: process.env.NEXT_PUBLIC_ENVIRONMENT || 'production',

  // Configure integration
  integrations: [
    new Sentry.BrowserTracing({
      tracePropagationTargets: ['localhost', /^\//],
    }),
    new Sentry.Replay({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],

  // Session Replay sample rate (for error sessions)
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,

  // Filter out noise
  ignoreErrors: [
    // Browser extensions
    'top.GLOBALS',
    'chrome-extension',
    'moz-extension',
    // Network errors
    'NetworkError',
    'Failed to fetch',
    // Ignore cancelled requests
    'AbortError',
  ],

  beforeSend(event, hint) {
    // Filter out errors from browser extensions
    if (event.exception) {
      const error = hint.originalException;
      if (error && typeof error === 'object' && 'stack' in error) {
        const stack = (error as Error).stack;
        if (stack?.includes('chrome-extension://') || stack?.includes('moz-extension://')) {
          return null;
        }
      }
    }
    return event;
  },
});
