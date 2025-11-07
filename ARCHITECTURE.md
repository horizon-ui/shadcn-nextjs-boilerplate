# Architecture Documentation

This document describes the architecture and patterns implemented in this Next.js 15 application, following the specifications in `AGENTS_FRONTEND.machine.yaml` and `AGENTS_BACKEND.yaml`.

## Overview

This is an enterprise-grade Next.js 15 application using the App Router with a server-first architecture, strict TypeScript, comprehensive error handling, and three-layer backend architecture.

## Core Principles

### Frontend (AGENTS_FRONTEND.machine.yaml)
1. **Server-First**: Use Server Components by default (RSC)
2. **Type Safety**: Strict TypeScript with branded types for critical values
3. **Performance**: LCP < 2.5s, INP < 200ms, CLS < 0.1
4. **Accessibility**: WCAG 2.1 AA compliance
5. **Security**: Input validation, output encoding, security headers

### Backend (AGENTS_BACKEND.yaml)
1. **Three-Layer Architecture**: Handler → Service → Repository
2. **Security First**: P0 security patterns never compromised
3. **Error Classification**: Transient (retry) vs Permanent (DLQ)
4. **Correlation IDs**: Every log and error includes correlation ID
5. **Write Classification**: Document sync vs async for every write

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

## Three-Layer Backend Architecture

Following AGENTS_BACKEND.yaml, server-side code is organized into three strict layers:

### Layer 1: Handler (Server Actions)

**Location**: `data/server/*.actions.ts`

**Responsibilities**:
- Parse and validate HTTP input with Zod
- Create request context with correlation IDs
- Call service layer
- Map domain objects to response DTOs
- Handle errors and return user-friendly messages

**Rules**:
- MUST use "use server" directive
- MAY import: services, middleware, types
- MUST NOT import: repository

**Example**:
```typescript
'use server';

export async function getUserAction(input: unknown): Promise<Result<UserDTO>> {
  // 1. Create context with correlation ID
  const context = createContext(undefined, currentUserId, currentUserRole);

  return runWithContext(context, async () => {
    // 2. Validate input
    const validation = InputSchema.safeParse(input);
    if (!validation.success) {
      return err(new ValidationError(validation.error.message));
    }

    // 3. Call service
    const service = new UserService();
    const result = await service.getUserById(userId);

    // 4. Return DTO
    return mapToDTO(result);
  });
}
```

### Layer 2: Service

**Location**: `services/*.service.ts`

**Responsibilities**:
- RBAC permission checks
- Business logic and rules
- Orchestration between repositories
- Write classification (sync vs async)

**Rules**:
- MAY import: repository, lib, types, utils
- MUST NOT import: handlers

**Example**:
```typescript
export class UserService {
  async updateUserRole(userId: UserId, newRole: Role): Promise<Result<User>> {
    // 1. RBAC check
    requirePermission(Permission.USER_DELETE);

    // 2. Write classification
    const classification = classifyWrite('user.role');
    // WRITE: SYNCHRONOUS - Reason: P0 security - Max delay: 0ms

    // 3. Business logic
    return await this.repository.update(userId, { role: newRole });
  }
}
```

### Layer 3: Repository

**Location**: `lib/repository/*.repository.ts`

**Responsibilities**:
- Database queries only (Drizzle, Prisma, etc.)
- Map database results to domain objects
- Handle database errors

**Rules**:
- MAY import: schemas, types
- MUST NOT import: handlers, services

**Example**:
```typescript
export class UserRepository {
  async findById(id: UserId): Promise<Result<User>> {
    try {
      const user = await db.user.findUnique({ where: { id } });
      return ok(user);
    } catch (error) {
      return err(new DatabaseError('Failed to find user', error));
    }
  }
}
```

## Error Classification

Following AGENTS_BACKEND.yaml, all errors are classified for retry behavior:

### ErrorType.TRANSIENT (Retry)
- Network errors
- Timeouts
- Rate limits
- Temporary database connection issues

### ErrorType.PERMANENT (DLQ - Do Not Retry)
- Validation errors
- Not found errors
- Authentication/authorization errors
- Business logic violations

### ErrorType.UNKNOWN
- Errors that need investigation
- Default classification

**Example**:
```typescript
export class RateLimitError extends AppError {
  constructor(message: string = 'Rate limit exceeded', retryAfter?: number) {
    super(message, 'RATE_LIMIT', 429, ErrorType.TRANSIENT);
  }
}

// Automatic retry for transient errors
await retryWithBackoff(async () => {
  return await apiCall();
}, 3, 1000);
```

## Write Classification

Following AGENTS_BACKEND.yaml, every write operation must be classified:

### SYNCHRONOUS Writes
- **Security-critical**: user.role, user.status (max delay: 0ms)
- **User preferences**: user.displayName, user.theme (max delay: 50ms)
- **Blocking operations**: account creation, session creation

### ASYNCHRONOUS Writes
- **Audit timestamps**: user.lastLoginAt (max delay: 10s)
- **Activity feeds**: notifications (max delay: 10s)

### ASYNCHRONOUS_WITH_DLQ
- **Audit logs**: compliance data (max delay: 30s)

**Example**:
```typescript
// WRITE: SYNCHRONOUS - Reason: P0 security requirement - Max delay: 0ms
async updateUserRole(userId: UserId, role: Role): Promise<Result<User>> {
  const classification = classifyWrite('user.role');
  logger.info(formatWriteComment(classification));

  // Always execute synchronously for security
  return await this.repository.update(userId, { role });
}

// WRITE: ASYNCHRONOUS - Reason: Timestamp for audit - Max delay: 10000ms
async recordLogin(userId: UserId): Promise<Result<void>> {
  const classification = classifyWrite('user.lastLoginAt');

  // Fire and forget - don't block request
  this.repository.updateLastLogin(userId).catch(logger.error);
  return ok(undefined);
}
```

## Correlation IDs

Following AGENTS_BACKEND.yaml, every log and error includes a correlation ID:

```typescript
import { runWithContext, createContext, getCorrelationId } from '@/lib/context';

// Create context at request entry point
const context = createContext(headers, userId, userRole, path);

// Run operations with context
runWithContext(context, async () => {
  // All logs automatically include correlation ID
  logger.info('Processing request');  // [correlationId] included

  // Errors include correlation ID
  throw new Error('Something failed');  // correlationId in error
});
```

## RBAC (Role-Based Access Control)

```typescript
import { requirePermission, Permission, Role } from '@/lib/rbac';

// Check permission (throws ForbiddenError if not authorized)
requirePermission(Permission.USER_WRITE);

// Check multiple permissions
requireAllPermissions([Permission.USER_WRITE, Permission.ADMIN_READ]);
requireAnyPermission([Permission.USER_WRITE, Permission.ADMIN_WRITE]);

// Check role
requireRole(Role.ADMIN);
```

## References

- `AGENTS_FRONTEND.machine.yaml` - Frontend architectural manifest
- `AGENTS_BACKEND.yaml` - Backend architectural manifest
- Next.js 15 documentation
- React Server Components
- TanStack Query
- Zustand
