/**
 * Sign-up API Route
 * Handles user registration with email/password
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createUser } from '@/lib/user-store';
import { validatePasswordStrength } from '@/lib/password';
import { logger } from '@/lib/logger';

// Validation schema
const SignUpSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required').optional(),
});

export async function POST(request: NextRequest) {
  try {
    // Parse and validate request body
    const body = await request.json();
    const result = SignUpSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: result.error.errors,
        },
        { status: 400 }
      );
    }

    const { email, password, name } = result.data;

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        {
          error: 'Password does not meet requirements',
          details: passwordValidation.errors,
        },
        { status: 400 }
      );
    }

    // Create user
    try {
      const user = await createUser({
        email,
        password,
        name,
        role: 'user', // Default role
      });

      logger.info('User created successfully', {
        userId: user.id,
        email: user.email,
      });

      return NextResponse.json(
        {
          success: true,
          message: 'Account created successfully',
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
          },
        },
        { status: 201 }
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'User already exists') {
        return NextResponse.json(
          {
            error: 'User already exists',
            message: 'An account with this email already exists',
          },
          { status: 409 }
        );
      }

      throw error;
    }
  } catch (error) {
    logger.error('Sign-up error', error instanceof Error ? error : new Error(String(error)));

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to create account',
      },
      { status: 500 }
    );
  }
}

export const runtime = 'edge';
