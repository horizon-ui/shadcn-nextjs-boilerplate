'use client';

/**
 * Global Error Boundary
 * Catches errors in the root layout (including layout.tsx errors)
 * This must re-render the entire HTML structure
 */

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log critical error
    console.error('CRITICAL: Global error in root layout:', error);

    // Send to Sentry - this is a critical error
    if (process.env.NODE_ENV === 'production') {
      import('@sentry/nextjs').then((Sentry) => {
        Sentry.captureException(error, {
          level: 'fatal',
          tags: {
            errorBoundary: 'global',
            digest: error.digest,
          },
        });
      }).catch(() => {
        // Sentry not available
      });
    }
  }, [error]);

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Application Error</title>
        <style>{`
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(to bottom, #ffffff, #f5f5f5);
            color: #1a1a1a;
            display: flex;
            align-items: center;
            justify-center;
            min-height: 100vh;
            padding: 1rem;
          }
          .container {
            max-width: 32rem;
            width: 100%;
            text-align: center;
          }
          .icon {
            width: 4rem;
            height: 4rem;
            margin: 0 auto 1.5rem;
            background: #fee;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-center;
            font-size: 2rem;
            color: #dc2626;
          }
          h1 {
            font-size: 2rem;
            font-weight: 700;
            margin-bottom: 0.5rem;
            color: #dc2626;
          }
          p {
            color: #666;
            margin-bottom: 2rem;
            line-height: 1.5;
          }
          .error-details {
            background: #f5f5f5;
            border: 1px solid #ddd;
            border-radius: 0.5rem;
            padding: 1rem;
            margin: 1.5rem 0;
            text-align: left;
            overflow: auto;
          }
          .error-details code {
            font-family: 'Courier New', monospace;
            font-size: 0.875rem;
            color: #dc2626;
            display: block;
            white-space: pre-wrap;
            word-break: break-all;
          }
          .error-id {
            font-size: 0.75rem;
            color: #999;
            margin-top: 0.5rem;
          }
          .buttons {
            display: flex;
            gap: 0.75rem;
            justify-content: center;
            flex-wrap: wrap;
          }
          button, a {
            padding: 0.625rem 1.5rem;
            border-radius: 0.375rem;
            font-size: 0.875rem;
            font-weight: 500;
            cursor: pointer;
            text-decoration: none;
            display: inline-block;
            transition: all 0.2s;
          }
          button {
            background: #1a1a1a;
            color: white;
            border: none;
          }
          button:hover {
            background: #333;
          }
          a {
            background: white;
            color: #1a1a1a;
            border: 1px solid #ddd;
          }
          a:hover {
            background: #f5f5f5;
          }
        `}</style>
      </head>
      <body>
        <div className="container">
          <div className="icon">⚠️</div>
          <h1>Critical Application Error</h1>
          <p>
            A critical error occurred that prevented the application from
            loading. Our team has been notified and is working on a fix.
          </p>

          {process.env.NODE_ENV === 'development' && error && (
            <div className="error-details">
              <strong>Development Error Details:</strong>
              <code>{error.message}</code>
              {error.digest && (
                <div className="error-id">Error ID: {error.digest}</div>
              )}
            </div>
          )}

          <div className="buttons">
            <button onClick={reset}>Try again</button>
            <a href="/">Go to homepage</a>
          </div>

          {error?.digest && process.env.NODE_ENV === 'production' && (
            <p className="error-id" style={{ marginTop: '1.5rem' }}>
              Reference ID: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
