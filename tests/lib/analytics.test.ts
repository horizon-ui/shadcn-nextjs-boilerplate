/**
 * Tests for analytics utilities
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { sendToAnalytics, trackEvent, trackPageView, trackError } from '@/lib/analytics';
import type { Metric } from 'web-vitals';

describe('analytics', () => {
  let sendBeaconMock: ReturnType<typeof vi.fn>;
  let fetchMock: ReturnType<typeof vi.fn>;
  let consoleLogMock: ReturnType<typeof vi.fn>;
  let consoleErrorMock: ReturnType<typeof vi.fn>;
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    // Mock navigator.sendBeacon
    sendBeaconMock = vi.fn().mockReturnValue(true);
    Object.defineProperty(global.navigator, 'sendBeacon', {
      value: sendBeaconMock,
      configurable: true,
    });

    // Mock fetch
    fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock;

    // Mock console methods
    consoleLogMock = vi.spyOn(console, 'log').mockImplementation(() => {});
    consoleErrorMock = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env.NODE_ENV = originalEnv;
  });

  describe('sendToAnalytics()', () => {
    it('should send metric via sendBeacon', () => {
      const metric: Metric = {
        name: 'LCP',
        value: 2500,
        id: 'test-id',
        delta: 100,
        rating: 'good',
        entries: [],
        navigationType: 'navigate',
      };

      sendToAnalytics(metric);

      expect(sendBeaconMock).toHaveBeenCalledWith(
        '/api/analytics/web-vitals',
        expect.any(Blob)
      );

      // Verify the blob content
      const blobArg = sendBeaconMock.mock.calls[0][1] as Blob;
      expect(blobArg.type).toBe('application/json');
    });

    it('should handle CLS metric with value multiplication', () => {
      const metric: Metric = {
        name: 'CLS',
        value: 0.1,
        id: 'test-id',
        delta: 0.05,
        rating: 'good',
        entries: [],
        navigationType: 'navigate',
      };

      sendToAnalytics(metric);

      expect(sendBeaconMock).toHaveBeenCalled();

      // CLS values should be multiplied by 1000
      const blobArg = sendBeaconMock.mock.calls[0][1] as Blob;
      blobArg.text().then((text) => {
        const data = JSON.parse(text);
        expect(data.value).toBe(100); // 0.1 * 1000
        expect(data.delta).toBe(50);  // 0.05 * 1000
      });
    });

    it('should fallback to fetch when sendBeacon is not available', () => {
      // Remove sendBeacon
      Object.defineProperty(global.navigator, 'sendBeacon', {
        value: undefined,
        configurable: true,
      });

      const metric: Metric = {
        name: 'FCP',
        value: 1800,
        id: 'test-id',
        delta: 100,
        rating: 'good',
        entries: [],
        navigationType: 'navigate',
      };

      sendToAnalytics(metric);

      expect(fetchMock).toHaveBeenCalledWith(
        '/api/analytics/web-vitals',
        expect.objectContaining({
          method: 'POST',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
          },
        })
      );
    });

    it('should handle fetch errors gracefully', async () => {
      // Remove sendBeacon
      Object.defineProperty(global.navigator, 'sendBeacon', {
        value: undefined,
        configurable: true,
      });

      fetchMock.mockRejectedValueOnce(new Error('Network error'));

      const metric: Metric = {
        name: 'LCP',
        value: 2500,
        id: 'test-id',
        delta: 100,
        rating: 'good',
        entries: [],
        navigationType: 'navigate',
      };

      sendToAnalytics(metric);

      // Wait for async error handling
      await vi.waitFor(() => {
        expect(consoleErrorMock).toHaveBeenCalledWith(
          'Failed to send analytics:',
          expect.any(Error)
        );
      });
    });

    it('should log in development mode', () => {
      process.env.NODE_ENV = 'development';

      const metric: Metric = {
        name: 'INP',
        value: 200,
        id: 'test-id',
        delta: 50,
        rating: 'good',
        entries: [],
        navigationType: 'navigate',
      };

      sendToAnalytics(metric);

      expect(consoleLogMock).toHaveBeenCalledWith(
        '[Web Vitals]',
        expect.objectContaining({
          name: 'INP',
          value: 200,
        })
      );
    });
  });

  describe('trackEvent()', () => {
    beforeEach(() => {
      // Mock window
      Object.defineProperty(global, 'window', {
        value: {
          location: {
            href: 'https://example.com/test',
          },
        },
        configurable: true,
      });
    });

    it('should send custom event via sendBeacon', () => {
      trackEvent('button_click', { buttonId: 'submit' });

      expect(sendBeaconMock).toHaveBeenCalledWith(
        '/api/analytics/events',
        expect.any(Blob)
      );
    });

    it('should include event name, timestamp, and URL', async () => {
      trackEvent('page_load', { duration: 1234 });

      const blobArg = sendBeaconMock.mock.calls[0][1] as Blob;
      const text = await blobArg.text();
      const data = JSON.parse(text);

      expect(data).toMatchObject({
        event: 'page_load',
        url: 'https://example.com/test',
        duration: 1234,
      });
      expect(data.timestamp).toBeDefined();
      expect(typeof data.timestamp).toBe('number');
    });

    it('should handle events without additional data', () => {
      trackEvent('simple_event');

      expect(sendBeaconMock).toHaveBeenCalledWith(
        '/api/analytics/events',
        expect.any(Blob)
      );
    });

    it('should not send when window is undefined (SSR)', () => {
      // Remove window
      const originalWindow = global.window;
      // @ts-expect-error - Testing SSR environment
      delete global.window;

      trackEvent('test_event');

      expect(sendBeaconMock).not.toHaveBeenCalled();

      // Restore window
      global.window = originalWindow;
    });

    it('should log in development mode', () => {
      process.env.NODE_ENV = 'development';

      trackEvent('test_event', { foo: 'bar' });

      expect(consoleLogMock).toHaveBeenCalledWith(
        '[Event]',
        'test_event',
        { foo: 'bar' }
      );
    });
  });

  describe('trackPageView()', () => {
    beforeEach(() => {
      Object.defineProperty(global, 'window', {
        value: {
          location: {
            href: 'https://example.com/test',
          },
        },
        configurable: true,
      });
    });

    it('should track page view with URL', async () => {
      trackPageView('/dashboard');

      const blobArg = sendBeaconMock.mock.calls[0][1] as Blob;
      const text = await blobArg.text();
      const data = JSON.parse(text);

      expect(data).toMatchObject({
        event: 'pageview',
        url: '/dashboard',
      });
    });
  });

  describe('trackError()', () => {
    beforeEach(() => {
      Object.defineProperty(global, 'window', {
        value: {
          location: {
            href: 'https://example.com/test',
          },
        },
        configurable: true,
      });
    });

    it('should track error with message and stack', async () => {
      const error = new Error('Test error');
      trackError(error);

      const blobArg = sendBeaconMock.mock.calls[0][1] as Blob;
      const text = await blobArg.text();
      const data = JSON.parse(text);

      expect(data).toMatchObject({
        event: 'error',
        message: 'Test error',
      });
      expect(data.stack).toBeDefined();
    });

    it('should include additional context', async () => {
      const error = new Error('Network failure');
      trackError(error, { endpoint: '/api/users', statusCode: 500 });

      const blobArg = sendBeaconMock.mock.calls[0][1] as Blob;
      const text = await blobArg.text();
      const data = JSON.parse(text);

      expect(data).toMatchObject({
        event: 'error',
        message: 'Network failure',
        endpoint: '/api/users',
        statusCode: 500,
      });
    });
  });
});
