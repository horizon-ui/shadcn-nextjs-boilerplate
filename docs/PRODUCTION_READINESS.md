# Production Readiness Checklist

This document tracks critical requirements for production deployment.

## ✅ Completed (Production-Ready)

### Testing & Quality
- [x] **Unit test coverage >90%** - Currently at 91.61%
- [x] **Coverage thresholds enforced** - 80% lines, 75% functions/branches
- [x] **Error classification system** - TRANSIENT/PERMANENT/UNKNOWN
- [x] **Result<T> pattern** - Functional error handling
- [x] **CI/CD pipeline** - GitHub Actions with quality gates
- [x] **Type safety** - Full TypeScript with strict mode

### Monitoring
- [x] **Web Vitals tracking** - LCP, CLS, FCP, INP, FID, TTFB
- [x] **Correlation IDs** - Distributed tracing support
- [x] **Structured logging** - JSON logging with context

### Infrastructure
- [x] **Cloudflare-first architecture** - Native R2, KV, D1
- [x] **Bundle analysis** - @next/bundle-analyzer configured
- [x] **Documentation** - DEPLOYMENT.md, ONBOARDING.md

## 🔴 Critical Blockers (Must Fix Before Production)

### Security
- [ ] **Configure wrangler.toml IDs** - KV namespace, D1 database, R2 bucket IDs are empty
  ```toml
  # wrangler.toml - BLOCKING: Add actual IDs before deployment
  [[kv_namespaces]]
  binding = "SESSIONS"
  id = ""  # ❌ EMPTY - MUST SET

  [[d1_databases]]
  database_id = ""  # ❌ EMPTY - MUST SET

  [[r2_buckets]]
  binding = "ASSETS"  # ❌ NO ID - MUST SET
  ```

- [ ] **Environment secrets** - Configure all secrets in Cloudflare
  ```bash
  wrangler secret put DATABASE_URL
  wrangler secret put JWT_SECRET
  wrangler secret put ENCRYPTION_KEY
  ```

- [ ] **Content Security Policy** - Add CSP headers to prevent XSS
  ```typescript
  // public/_headers - ADD CSP
  /*
    Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';
  ```

- [ ] **Rate limiting** - Implement actual rate limiting (currently only error class exists)
  ```typescript
  // middleware.ts - ADD RATE LIMITING
  import { Ratelimit } from "@upstash/ratelimit";
  // OR use Cloudflare Workers rate limiting
  ```

### Error Handling
- [ ] **Enable Sentry** - Currently commented out in logger.ts:110
  ```typescript
  // TODO: Send to Sentry or other logging service
  // Sentry.init({ dsn: process.env.SENTRY_DSN });
  ```

- [ ] **React Error Boundaries** - Add global error boundary
  ```tsx
  // app/error.tsx - CREATE THIS FILE
  'use client';
  export default function Error({ error, reset }) { ... }
  ```

- [ ] **Global error handlers** - Unhandled promise rejections
  ```typescript
  // app/global-error.tsx - CREATE THIS FILE
  process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection', reason);
  });
  ```

### Testing
- [ ] **Integration tests** - Test API routes end-to-end
- [ ] **E2E tests** - Add Playwright for critical user flows
  ```bash
  npm install -D @playwright/test
  # Test: signup -> login -> dashboard -> logout
  ```

### Monitoring
- [ ] **Analytics backend** - Web Vitals are tracked but not stored
  ```typescript
  // app/api/analytics/web-vitals/route.ts
  // Currently no persistence - add to D1 or external service
  ```

- [ ] **Alerting** - Set up alerts for errors/performance
  - Sentry alerts for error rate spikes
  - Cloudflare Analytics for traffic anomalies
  - Dead Letter Queue monitoring

- [ ] **APM/Tracing** - Application Performance Monitoring
  - Consider: Datadog, New Relic, or Cloudflare Workers Analytics

## 🟡 High Priority (Should Fix)

### Performance
- [ ] **Caching strategy**
  - CDN caching headers (currently basic)
  - Service Worker for offline support
  - React Query/SWR cache configuration

- [ ] **Image optimization**
  - Use next/image everywhere
  - Configure Cloudflare Image Resizing
  - WebP/AVIF format conversion

- [ ] **Code splitting verification**
  - Audit bundle with `ANALYZE=true npm run build`
  - Ensure dynamic imports for heavy components
  - Tree-shaking verification

### Database
- [ ] **D1 database setup**
  ```bash
  wrangler d1 create production-db
  wrangler d1 execute production-db --file=./migrations/0001_init.sql
  ```

- [ ] **Migration strategy**
  - Use Drizzle ORM or Prisma for D1
  - Version control for schema changes
  - Rollback procedures

- [ ] **Repository tests** - lib/repository/user.repository.ts has no tests

### Security
- [ ] **Input validation** - Add Zod schemas for all API routes
  ```typescript
  import { z } from 'zod';
  const userSchema = z.object({ email: z.string().email() });
  ```

- [ ] **CSRF protection** - Add CSRF tokens for state-changing operations

- [ ] **Security headers** - Expand _headers file
  ```
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=()
  ```

### CI/CD
- [ ] **Staging environment** - Deploy to staging before production
- [ ] **Smoke tests** - Run basic health checks after deployment
  ```bash
  curl https://your-app.pages.dev/api/health
  ```

- [ ] **Rollback procedure** - Document and test rollback
  ```bash
  wrangler pages deployment tail  # Monitor deployment
  # Manual rollback via Cloudflare dashboard if needed
  ```

## 🟢 Nice to Have (Recommended)

### Testing
- [ ] **Visual regression tests** - Chromatic or Percy
- [ ] **Load testing** - k6 or Artillery for performance testing
- [ ] **Contract testing** - Pact for API contracts
- [ ] **Mutation testing** - Stryker to verify test quality

### Observability
- [ ] **Distributed tracing** - OpenTelemetry integration
- [ ] **Custom metrics dashboard** - Grafana or Cloudflare dashboard
- [ ] **User session replay** - LogRocket or FullStory
- [ ] **Real User Monitoring** - Beyond synthetic monitoring

### Developer Experience
- [ ] **Pre-commit hooks** - Husky + lint-staged
  ```bash
  npm install -D husky lint-staged
  npx husky install
  ```

- [ ] **Commit linting** - Conventional commits
  ```bash
  npm install -D @commitlint/cli @commitlint/config-conventional
  ```

- [ ] **Changelog generation** - standard-version or semantic-release

- [ ] **ADR documentation** - Architecture Decision Records

### Performance
- [ ] **Edge caching** - Cloudflare Cache API
  ```typescript
  const cache = caches.default;
  const cachedResponse = await cache.match(request);
  ```

- [ ] **Incremental Static Regeneration** - Next.js ISR for pages
- [ ] **Streaming SSR** - React 18 Suspense for server components

### Reliability
- [ ] **Circuit breaker** - Prevent cascading failures
  ```typescript
  import { CircuitBreaker } from 'opossum';
  const breaker = new CircuitBreaker(apiCall);
  ```

- [ ] **Retry with jitter** - Add jitter to retryWithBackoff to prevent thundering herd
  ```typescript
  const jitter = Math.random() * 1000;
  const delay = initialDelay * Math.pow(2, attempt) + jitter;
  ```

- [ ] **Dead Letter Queue** - Store failed operations for retry
  ```typescript
  // Use Cloudflare Queues for DLQ
  export default {
    async queue(batch, env) { /* process failed operations */ }
  }
  ```

- [ ] **Health check endpoint** - /api/health with dependency checks
  ```typescript
  // Check: Database, KV, R2 connectivity
  export async function GET() {
    const health = {
      status: 'healthy',
      database: await checkDB(),
      kv: await checkKV(),
    };
  }
  ```

## Pre-Flight Checklist

Before deploying to production:

1. **Run full test suite**
   ```bash
   npm run test:coverage  # Must pass with >80% coverage
   npm run lint           # Must pass with no errors
   npm run type-check     # Must pass with no errors
   ```

2. **Verify environment variables**
   ```bash
   # Check all required vars are set in Cloudflare
   wrangler pages deployment create --env production
   ```

3. **Test in staging**
   ```bash
   # Deploy to staging first
   git push origin main  # Triggers staging deploy
   # Run smoke tests
   curl https://staging.your-app.pages.dev/api/health
   ```

4. **Security scan**
   ```bash
   npm audit --production  # No high/critical vulnerabilities
   # Check for exposed secrets
   git secrets --scan
   ```

5. **Performance baseline**
   ```bash
   # Lighthouse CI
   npm run lighthouse
   # Must meet: Performance >90, Accessibility >95, Best Practices >90
   ```

6. **Database migrations**
   ```bash
   # Apply migrations to production D1
   wrangler d1 execute production-db --file=./migrations/latest.sql
   ```

7. **Monitoring setup**
   ```bash
   # Verify Sentry is receiving events
   # Verify Web Vitals are being logged
   # Set up alerts for error rate >1%
   ```

8. **Documentation review**
   - [ ] README.md is up-to-date
   - [ ] DEPLOYMENT.md has correct steps
   - [ ] ONBOARDING.md reflects current setup
   - [ ] API documentation exists (if exposing APIs)

9. **Rollback plan**
   - [ ] Document how to rollback deployment
   - [ ] Test rollback in staging
   - [ ] Identify rollback owners (who has access)

10. **Incident response**
    - [ ] Create runbook for common issues
    - [ ] Define SLA/SLO (e.g., 99.9% uptime)
    - [ ] Set up on-call rotation (if applicable)
    - [ ] PagerDuty/OpsGenie integration

## Post-Deployment

1. **Monitor for 1 hour**
   - Watch error rates in Sentry
   - Check Web Vitals for regressions
   - Monitor traffic patterns

2. **Verify critical user flows**
   - Can users sign up?
   - Can users log in?
   - Are API requests succeeding?

3. **Check performance**
   - No significant P95 latency increase
   - No memory leaks (check Workers analytics)
   - No increase in error rate

4. **Update status page** (if you have one)
   - Mark deployment as successful
   - Announce new features

## Severity Definitions

- **🔴 Critical Blockers**: Will cause production outage or security breach
- **🟡 High Priority**: Significantly impacts user experience or reliability
- **🟢 Nice to Have**: Improves developer experience or operational efficiency

---

**Last Updated**: 2025-11-07
**Version**: 1.0.0
**Owner**: Engineering Team
