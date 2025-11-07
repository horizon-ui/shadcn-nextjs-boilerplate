/**
 * User Profile API
 * GET - Get current user profile
 * PATCH - Update user profile
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getRequiredSession } from '@/lib/auth-utils';
import { findUserById, updateUser } from '@/lib/user-store';
import { logger } from '@/lib/logger';

// Validation schema for profile updates
const UpdateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  image: z.string().url().optional(),
});

/**
 * GET - Get current user profile
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getRequiredSession();
    const user = await findUserById(session.user.id);

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Return safe user data (no password)
    return NextResponse.json({
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image,
      role: user.role,
      provider: user.provider,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  } catch (error) {
    logger.error('Profile fetch error', error instanceof Error ? error : new Error(String(error)));
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

/**
 * PATCH - Update user profile
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getRequiredSession();
    const body = await request.json();

    // Validate request body
    const result = UpdateProfileSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: result.error.errors,
        },
        { status: 400 }
      );
    }

    // Update user
    const updatedUser = await updateUser(session.user.id, result.data);

    if (!updatedUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    logger.info('Profile updated', {
      userId: updatedUser.id,
      email: updatedUser.email,
    });

    // Return updated user data (no password)
    return NextResponse.json({
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      image: updatedUser.image,
      role: updatedUser.role,
      provider: updatedUser.provider,
      updatedAt: updatedUser.updatedAt,
    });
  } catch (error) {
    logger.error('Profile update error', error instanceof Error ? error : new Error(String(error)));
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}

export const runtime = 'edge';
