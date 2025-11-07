/**
 * Change Password API
 * POST - Change user password
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getRequiredSession } from '@/lib/auth-utils';
import { changePassword } from '@/lib/user-store';
import { validatePasswordStrength } from '@/lib/password';
import { logger } from '@/lib/logger';

// Validation schema
const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

/**
 * POST - Change password
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getRequiredSession();

    // Check if user uses password authentication
    if (!session.user.email) {
      return NextResponse.json(
        { error: 'Email not found in session' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const result = ChangePasswordSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: result.error.errors,
        },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = result.data;

    // Validate new password strength
    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        {
          error: 'Password does not meet requirements',
          details: passwordValidation.errors,
        },
        { status: 400 }
      );
    }

    // Check if new password is same as current
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: 'New password must be different from current password' },
        { status: 400 }
      );
    }

    // Change password
    const success = await changePassword(
      session.user.id,
      currentPassword,
      newPassword
    );

    if (!success) {
      return NextResponse.json(
        { error: 'Current password is incorrect' },
        { status: 401 }
      );
    }

    logger.info('Password changed', {
      userId: session.user.id,
      email: session.user.email,
    });

    return NextResponse.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    logger.error('Password change error', error instanceof Error ? error : new Error(String(error)));
    return NextResponse.json(
      { error: 'Failed to change password' },
      { status: 500 }
    );
  }
}

export const runtime = 'edge';
