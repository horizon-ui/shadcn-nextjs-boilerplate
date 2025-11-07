/**
 * Web Vitals Analytics Endpoint
 * Receives Core Web Vitals metrics from the client
 * Validates input with Zod and persists to storage
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';

export const runtime = 'edge';

// Zod schema for input validation
const WebVitalMetricSchema = z.object({
  name: z.enum(['CLS', 'FCP', 'FID', 'INP', 'LCP', 'TTFB']),
  value: z.number().nonnegative(),
  id: z.string().min(1),
  delta: z.number(),
  rating: z.enum(['good', 'needs-improvement', 'poor']),
});

type WebVitalMetric = z.infer<typeof WebVitalMetricSchema>;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate input with Zod
    const result = WebVitalMetricSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Invalid metric data', details: result.error.errors },
        { status: 400 }
      );
    }

    const metric = result.data;

    // Log the metric
    logger.info('Web Vital received', {
      metric: metric.name,
      value: metric.value,
      rating: metric.rating,
    });

    // Persist to Cloudflare D1 (SQLite at edge)
    // Uncomment when D1 is configured:
    /*
    const db = env.DB; // From wrangler.toml bindings
    await db.prepare(`
      INSERT INTO web_vitals (name, value, rating, user_agent, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(
      metric.name,
      metric.value,
      metric.rating,
      request.headers.get('user-agent') || 'unknown',
      new Date().toISOString()
    ).run();
    */

    // Or persist to Cloudflare KV for aggregation
    /*
    const kv = env.ANALYTICS; // From wrangler.toml bindings
    const key = `vitals:${metric.name}:${new Date().toISOString().split('T')[0]}`;
    const existing = await kv.get(key, 'json') || [];
    existing.push({ value: metric.value, rating: metric.rating, timestamp: Date.now() });
    await kv.put(key, JSON.stringify(existing), { expirationTtl: 86400 * 30 }); // 30 days
    */

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error('Failed to process web vital', error instanceof Error ? error : new Error(String(error)));
    return NextResponse.json(
      { error: 'Failed to process metric' },
      { status: 500 }
    );
  }
}
