/**
 * Web Vitals Analytics Endpoint
 * Receives Core Web Vitals metrics from the client
 */

import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';

export const runtime = 'edge';

interface WebVitalMetric {
  name: string;
  value: number;
  id: string;
  delta: number;
  rating: 'good' | 'needs-improvement' | 'poor';
}

export async function POST(request: NextRequest) {
  try {
    const metric: WebVitalMetric = await request.json();

    // Log the metric
    logger.info('Web Vital', {
      metric: metric.name,
      value: metric.value,
      rating: metric.rating,
      id: metric.id,
    });

    // TODO: Send to external analytics service (Logflare, Cloudflare Analytics, etc.)
    // Example:
    // await sendToLogflare(metric);

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error('Failed to process web vital', error);
    return NextResponse.json(
      { error: 'Failed to process metric' },
      { status: 500 }
    );
  }
}
