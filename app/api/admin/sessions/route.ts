/**
 * Session Monitoring API (Admin only)
 * GET - Get all active sessions
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-utils';
import { getAllUsers } from '@/lib/user-store';
import { logger } from '@/lib/logger';

/**
 * GET - Get all users and their session info
 * Admin only
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();

    const users = await getAllUsers();

    // Transform user data to session monitoring format
    const sessions = users.map((user) => ({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      provider: user.provider,
      createdAt: user.createdAt,
      lastActivity: user.updatedAt,
    }));

    logger.info('Sessions fetched by admin');

    return NextResponse.json({
      sessions,
      totalCount: sessions.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Sessions fetch error', error instanceof Error ? error : new Error(String(error)));

    if (error instanceof Error && error.message.includes('redirect')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
}

export const runtime = 'edge';
