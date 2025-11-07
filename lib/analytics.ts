/**
 * Web Analytics and Vitals Tracking
 * Tracks Core Web Vitals and sends to analytics providers
 */

import type { Metric } from 'web-vitals';

interface AnalyticsEvent {
  name: string;
  value: number;
  id: string;
  delta: number;
  rating: 'good' | 'needs-improvement' | 'poor';
}

/**
 * Send analytics event to Cloudflare Web Analytics
 * Can also be extended to send to other providers (Google Analytics, etc.)
 */
export function sendToAnalytics(metric: Metric) {
  const body: AnalyticsEvent = {
    name: metric.name,
    value: Math.round(
      metric.name === 'CLS' ? metric.value * 1000 : metric.value
    ),
    id: metric.id,
    delta: Math.round(
      metric.name === 'CLS' ? metric.delta * 1000 : metric.delta
    ),
    rating: metric.rating,
  };

  // Send to Cloudflare Web Analytics via beacon
  if (navigator.sendBeacon) {
    const blob = new Blob([JSON.stringify(body)], {
      type: 'application/json',
    });
    navigator.sendBeacon('/api/analytics/web-vitals', blob);
  }

  // Fallback to fetch
  if (!navigator.sendBeacon) {
    fetch('/api/analytics/web-vitals', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
      },
      keepalive: true,
    }).catch((error) => {
      console.error('Failed to send analytics:', error);
    });
  }

  // Log in development
  if (process.env.NODE_ENV === 'development') {
    console.log('[Web Vitals]', body);
  }
}

/**
 * Track custom events
 */
export function trackEvent(eventName: string, data?: Record<string, unknown>) {
  if (typeof window === 'undefined') return;

  // Send to analytics provider
  if (navigator.sendBeacon) {
    const blob = new Blob(
      [
        JSON.stringify({
          event: eventName,
          timestamp: Date.now(),
          url: window.location.href,
          ...data,
        }),
      ],
      { type: 'application/json' }
    );
    navigator.sendBeacon('/api/analytics/events', blob);
  }

  // Log in development
  if (process.env.NODE_ENV === 'development') {
    console.log('[Event]', eventName, data);
  }
}

/**
 * Track page views
 */
export function trackPageView(url: string) {
  trackEvent('pageview', { url });
}

/**
 * Track errors
 */
export function trackError(error: Error, context?: Record<string, unknown>) {
  trackEvent('error', {
    message: error.message,
    stack: error.stack,
    ...context,
  });
}
