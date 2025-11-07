# Deployment Guide

This guide covers deploying the application to Cloudflare Pages.

## Prerequisites

- Node.js 20+ installed locally
- Cloudflare account
- GitHub repository connected to Cloudflare Pages

## Environment Variables

### Required Variables

Create these in your Cloudflare Pages dashboard or via Wrangler CLI:

```bash
# OpenAI
NEXT_PUBLIC_OPENAI_API_KEY=sk-...
NEXT_PUBLIC_OPENAI_ASSISTANT_KEY=asst_...

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_...
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Site Configuration
NEXT_PUBLIC_SITE_URL=https://your-domain.com

# AWS S3 (if using)
NEXT_PUBLIC_AWS_S3_REGION=eu-north-1
NEXT_PUBLIC_AWS_S3_ACCESS_KEY_ID=...
NEXT_PUBLIC_AWS_S3_SECRET_ACCESS_KEY=...
NEXT_PUBLIC_AWS_S3_BUCKET_NAME=...
```

### Setting Variables via Wrangler CLI

```bash
# Install Wrangler
npm install -g wrangler

# Login to Cloudflare
wrangler login

# Set secrets (production)
wrangler pages secret put STRIPE_SECRET_KEY
wrangler pages secret put NEXT_PUBLIC_OPENAI_API_KEY

# Set secrets (preview)
wrangler pages secret put STRIPE_SECRET_KEY --env preview
```

## Cloudflare Pages Setup

### 1. Connect GitHub Repository

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to Pages
3. Click "Create a project"
4. Connect your GitHub repository
5. Select the repository: `your-org/shadcn-nextjs-boilerplate`

### 2. Configure Build Settings

```yaml
Build command: npm run build
Build output directory: .next
Root directory: /
```

### 3. Environment Variables

Add all required environment variables in the Cloudflare Pages settings.

### 4. Custom Domains

1. Go to your Pages project
2. Click "Custom domains"
3. Add your domain
4. Update DNS records as instructed

## CI/CD Pipeline

The repository includes GitHub Actions workflows for automated deployment:

### Workflows

1. **ci.yml** - Runs on PRs and pushes
   - Linting
   - Type checking
   - Tests
   - Build verification

2. **deploy.yml** - Deploys to production
   - Runs on push to `main`
   - Runs tests
   - Builds application
   - Deploys to Cloudflare Pages

3. **preview.yml** - Creates preview deployments
   - Runs on PRs
   - Creates preview URL
   - Comments URL on PR

### Required GitHub Secrets

Add these secrets to your GitHub repository:

```
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_ACCOUNT_ID=...
NEXT_PUBLIC_SITE_URL=...
STRIPE_SECRET_KEY=...
NEXT_PUBLIC_OPENAI_API_KEY=...
```

## Manual Deployment

### Using Wrangler CLI

```bash
# Install dependencies
npm ci

# Build the application
npm run build

# Deploy to production
wrangler pages deploy .next --project-name=shadcn-nextjs-boilerplate

# Deploy to preview
wrangler pages deploy .next --project-name=shadcn-nextjs-boilerplate --branch=preview
```

### Using Git

Simply push to the `main` branch - Cloudflare Pages will automatically deploy.

```bash
git push origin main
```

## Cloudflare Resources Setup

### KV Namespace (Sessions/Cache)

```bash
# Create KV namespace
wrangler kv:namespace create "SESSIONS"
wrangler kv:namespace create "CACHE"

# Update wrangler.toml with the IDs returned
```

### D1 Database (SQLite)

```bash
# Create D1 database
wrangler d1 create production

# Run migrations
wrangler d1 execute production --file=./migrations/schema.sql

# Update wrangler.toml with the database ID
```

### R2 Storage (Object Storage)

```bash
# Create R2 bucket
wrangler r2 bucket create assets

# Update wrangler.toml with bucket name
```

## Post-Deployment

### 1. Verify Deployment

- Check that the application loads
- Test authentication flows
- Verify API routes work
- Check error tracking is active

### 2. Configure DNS

If using a custom domain:

1. Add CNAME record: `your-domain.com` → `your-project.pages.dev`
2. Wait for DNS propagation (up to 48 hours)
3. Verify SSL certificate is active

### 3. Enable Cloudflare Features

- **WAF**: Enable Web Application Firewall rules
- **DDoS Protection**: Enabled by default
- **Bot Management**: Configure bot protection
- **Analytics**: Enable Web Analytics
- **Cache**: Configure caching rules

## Monitoring

### Cloudflare Analytics

View analytics in the Cloudflare Dashboard:
- Page views and requests
- Bandwidth usage
- Geographic distribution
- Performance metrics

### Error Tracking

Errors are logged to:
- Cloudflare Workers logs
- External monitoring (if configured)

View logs:
```bash
wrangler pages deployment tail
```

## Rollback Procedures

### Rollback to Previous Deployment

1. Go to Cloudflare Pages dashboard
2. Navigate to "Deployments"
3. Find the previous working deployment
4. Click "Rollback to this deployment"

### Rollback via CLI

```bash
# List deployments
wrangler pages deployment list

# Promote a specific deployment
wrangler pages deployment promote <DEPLOYMENT_ID>
```

### Rollback via Git

```bash
# Revert to previous commit
git revert HEAD
git push origin main

# Or reset to specific commit
git reset --hard <commit-hash>
git push --force origin main
```

## Troubleshooting

### Build Failures

1. Check build logs in Cloudflare Dashboard
2. Verify all environment variables are set
3. Test build locally: `npm run build`
4. Check Node.js version compatibility

### Runtime Errors

1. Check Cloudflare Workers logs
2. Verify environment variables are correct
3. Check for incompatible Node.js APIs
4. Test with preview deployment first

### Performance Issues

1. Check Cloudflare Analytics
2. Verify caching is configured correctly
3. Check for large bundle sizes: `npm run analyze`
4. Review Web Vitals metrics

## Support

- [Cloudflare Pages Documentation](https://developers.cloudflare.com/pages/)
- [Next.js on Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/nextjs/)
- [Wrangler CLI Documentation](https://developers.cloudflare.com/workers/wrangler/)
