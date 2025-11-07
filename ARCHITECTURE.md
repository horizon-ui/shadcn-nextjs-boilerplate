# Architecture Documentation

This document describes the architecture and patterns implemented in this Next.js 15 application, following the specifications in `AGENTS_FRONTEND.machine.yaml`.

## Overview

This is an enterprise-grade Next.js 15 application using the App Router with a server-first architecture, strict TypeScript, and comprehensive error handling.

## Core Principles

1. **Server-First**: Use Server Components by default (RSC)
2. **Type Safety**: Strict TypeScript with branded types for critical values
3. **Performance**: LCP < 2.5s, INP < 200ms, CLS < 0.1
4. **Accessibility**: WCAG 2.1 AA compliance
5. **Security**: Input validation, output encoding, security headers

## Folder Structure

```
├── app/                    # Next.js 15 App Router
│   ├── layout.tsx         # Root layout with RootProviders
│   ├── loading.tsx        # Global loading UI
│   ├── error.tsx          # Global error boundary
│   ├── not-found.tsx      # 404 page
│   └── ...                # Routes
├── components/
│   ├── ui/                # Atomic, stateless components (shadcn)
│   ├── layout/            # Site structure (header, sidebar)
│   ├── features/          # Stateful feature components
│   ├── providers/         # Context and provider components
│   └── error-boundaries/  # Error boundary components
├── data/
│   ├── server/            # Server actions, data fetching
│   └── client/            # TanStack Query hooks
├── lib/                   # Utilities (db, api, errors, logger)
├── services/              # Business logic with Result<T>
├── stores/                # Zustand stores (feature-scoped)
├── types/                 # TypeScript types & branded types
├── validation/            # Zod schemas
└── config/                # External JSON configs
```

## Key Patterns

### 1. Result<T> Type

Used for operational error handling in services and server actions:

```typescript
import { Result, ok, err } from '@/types/result';

async function fetchUser(id: string): Promise<Result<User>> {
  try {
    const user = await db.user.findUnique({ where: { id } });
    if (!user) {
      return err(new NotFoundError('User not found'));
    }
    return ok(user);
  } catch (error) {
    return err(error);
  }
}
```

### 2. Branded Types

Type-safe strings for critical values:

```typescript
import { ImageUrl, UserId, Email } from '@/types/branded';

const imageUrl: ImageUrl = createImageUrl('/path/to/image.jpg');
const userId: UserId = createUserId('user-123');
const email: Email = createEmail('user@example.com');
```

### 3. Server Actions

Server actions with Zod validation and Result<T> returns:

```typescript
'use server';

import { z } from 'zod';
import { Result, ok, err } from '@/types/result';

const InputSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

export async function createUser(input: unknown): Promise<Result<User>> {
  const validation = InputSchema.safeParse(input);
  if (!validation.success) {
    return err(new ValidationError(validation.error.message));
  }

  // ... implementation
  return ok(user);
}
```

### 4. Cloudflare Images Integration

Optimized image handling with presets:

```typescript
// In components
import { OptimizedImage } from '@/components/ui/optimized-image';
import { ResponsiveImage } from '@/components/ui/responsive-image';

// Simple optimized image
<OptimizedImage
  src="/path/to/image.jpg"
  alt="Description"
  width={800}
  height={600}
  quality={85}
/>

// Responsive image with preset
<ResponsiveImage
  src="/path/to/image.jpg"
  alt="Description"
  preset="hero"
  priority
/>
```

Configuration in `config/images.json`:
- Presets: hero, thumbnail, avatar, card, gallery
- Cloudflare Images transformations
- Automatic srcset generation

### 5. Error Boundaries

Client-side error boundaries with retry and reporting:

```typescript
import { FeatureErrorBoundary } from '@/components/error-boundaries/feature-error-boundary';

<FeatureErrorBoundary>
  <YourComponent />
</FeatureErrorBoundary>
```

### 6. Theme Support

Dark/light mode with next-themes:

```typescript
import { ThemeToggle } from '@/components/ui/theme-toggle';

// Toggle component
<ThemeToggle />
```

### 7. State Management

**TanStack Query** for server state:
```typescript
import { useQuery } from '@tanstack/react-query';

const { data, isLoading, error } = useQuery({
  queryKey: ['user', userId],
  queryFn: () => fetchUser(userId),
});
```

**Zustand** for client state:
```typescript
import { useExampleStore } from '@/stores/example.store';

const count = useExampleStore((state) => state.count);
const increment = useExampleStore((state) => state.increment);
```

## Security

### Headers

Security headers configured in `next.config.js`:
- X-Frame-Options: SAMEORIGIN
- X-Content-Type-Options: nosniff
- Referrer-Policy: origin-when-cross-origin
- Permissions-Policy
- Strict-Transport-Security

### Input Validation

All inputs validated with Zod:
- Server actions
- API routes
- Form submissions
- Configuration files

### CSRF Protection

Built into Next.js server actions.

## Performance

### Image Optimization

- Cloudflare Images for transformations
- Automatic WebP/AVIF conversion
- Responsive images with srcset
- Lazy loading by default
- Priority loading for LCP images

### Code Splitting

- Dynamic imports for heavy components
- Route-based splitting (App Router)

### Caching

- Server-side: Next.js fetch with cache strategies
- Client-side: TanStack Query with 5min stale time

## TypeScript Configuration

Strict mode enabled:
- `strict: true`
- `noUncheckedIndexedAccess: true`
- `noUnusedLocals: true`
- `noUnusedParameters: true`

## Scripts

```bash
npm run dev              # Development server
npm run build            # Production build
npm run start            # Production server
npm run lint             # ESLint
npm run lint:fix         # ESLint with auto-fix
npm run type-check       # TypeScript type checking
npm run format           # Format with Prettier
npm run format:check     # Check formatting
```

## Environment Variables

See `.env.local.example` for required variables.

## Error Handling

Three types of errors:

1. **Programming errors**: Throw (bugs, should crash)
2. **Operational errors**: Return Result<T> (expected failures)
3. **Validation errors**: Return user-friendly messages

## Logging

Structured logging with correlation IDs:
```typescript
import { logger } from '@/lib/logger';

logger.info('User created', { userId, email });
logger.error('Failed to create user', error, { userId });
```

## References

- `AGENTS_FRONTEND.machine.yaml` - Full architectural manifest
- Next.js 15 documentation
- React Server Components
- TanStack Query
- Zustand
