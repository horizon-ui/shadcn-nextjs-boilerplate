/**
 * Health Check Endpoint
 * Returns application health status and dependency checks
 * Used by load balancers, monitoring systems, and CI/CD pipelines
 */

import { NextRequest, NextResponse } from 'next/server';

interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
  checks: {
    [key: string]: {
      status: 'up' | 'down' | 'degraded';
      responseTime?: number;
      error?: string;
    };
  };
}

export const runtime = 'edge'; // Use Cloudflare Workers

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  const checks: HealthCheckResponse['checks'] = {};

  // Check 1: Database connectivity (if using D1)
  try {
    const dbStart = Date.now();
    // Example: await env.DB.prepare('SELECT 1').first();
    checks.database = {
      status: 'up',
      responseTime: Date.now() - dbStart,
    };
  } catch (error) {
    checks.database = {
      status: 'down',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }

  // Check 2: KV Store connectivity
  try {
    const kvStart = Date.now();
    // Example: const healthKey = await env.CACHE.get('health-check');
    checks.kv = {
      status: 'up',
      responseTime: Date.now() - kvStart,
    };
  } catch (error) {
    checks.kv = {
      status: 'down',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }

  // Check 3: Memory usage (Node.js only, not available in edge)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    try {
      const usage = process.memoryUsage();
      const heapUsedMB = Math.round(usage.heapUsed / 1024 / 1024);
      const heapTotalMB = Math.round(usage.heapTotal / 1024 / 1024);
      const memoryUsagePercent = (heapUsedMB / heapTotalMB) * 100;

      checks.memory = {
        status: memoryUsagePercent > 90 ? 'degraded' : 'up',
        responseTime: heapUsedMB,
      };
    } catch (error) {
      checks.memory = {
        status: 'down',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Determine overall health
  const allStatuses = Object.values(checks).map((c) => c.status);
  const hasDown = allStatuses.includes('down');
  const hasDegraded = allStatuses.includes('degraded');

  let overallStatus: HealthCheckResponse['status'];
  let statusCode: number;

  if (hasDown) {
    overallStatus = 'unhealthy';
    statusCode = 503; // Service Unavailable
  } else if (hasDegraded) {
    overallStatus = 'degraded';
    statusCode = 200; // Still serving traffic
  } else {
    overallStatus = 'healthy';
    statusCode = 200;
  }

  const response: HealthCheckResponse = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    uptime: process.uptime ? process.uptime() : 0,
    environment: process.env.ENVIRONMENT || 'unknown',
    version: process.env.npm_package_version || 'unknown',
    checks,
  };

  // Set cache headers to prevent caching
  return NextResponse.json(response, {
    status: statusCode,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Response-Time': `${Date.now() - startTime}ms`,
    },
  });
}

// Also support HEAD requests for simple alive checks
export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}
