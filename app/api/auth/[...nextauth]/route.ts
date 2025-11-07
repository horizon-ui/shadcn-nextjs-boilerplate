/**
 * NextAuth.js API Route Handler
 * Handles all authentication routes:
 * - GET /api/auth/signin
 * - POST /api/auth/signin/:provider
 * - GET/POST /api/auth/callback/:provider
 * - GET /api/auth/signout
 * - POST /api/auth/signout
 * - GET /api/auth/session
 * - GET /api/auth/csrf
 * - GET /api/auth/providers
 */

import { handlers } from '@/auth.config';

export const { GET, POST } = handlers;

export const runtime = 'edge'; // Use Cloudflare Workers
