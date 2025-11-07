# Google Identity Platform Setup Guide

Complete guide to configure Google OAuth authentication with NextAuth.js.

## Prerequisites

- Google Cloud account
- Project with Google Identity Platform enabled
- Next.js application deployed (or localhost for testing)

---

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **"Select a Project"** → **"New Project"**
3. Enter project name (e.g., "My App Auth")
4. Click **"Create"**

---

## Step 2: Enable Google Identity Platform

1. In your Google Cloud project, go to **APIs & Services** → **Library**
2. Search for **"Google+ API"** or **"Google Identity Platform"**
3. Click **"Enable"**

---

## Step 3: Configure OAuth Consent Screen

1. Go to **APIs & Services** → **"OAuth consent screen"**
2. Select **"External"** (or Internal if using Google Workspace)
3. Click **"Create"**

### Fill in App Information:

```
App name: Your App Name
User support email: your-email@example.com
Application home page: https://your-domain.com (or http://localhost:3000)
Application privacy policy link: https://your-domain.com/privacy
Application terms of service link: https://your-domain.com/terms
Authorized domains: your-domain.com
Developer contact information: your-email@example.com
```

4. Click **"Save and Continue"**

### Add Scopes:

1. Click **"Add or Remove Scopes"**
2. Select these scopes:
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `openid`
3. Click **"Update"** → **"Save and Continue"**

### Test Users (for External apps in development):

1. Add test users (your Gmail addresses)
2. Click **"Save and Continue"**

---

## Step 4: Create OAuth 2.0 Credentials

1. Go to **APIs & Services** → **"Credentials"**
2. Click **"Create Credentials"** → **"OAuth client ID"**
3. Select **"Web application"**

### Configure OAuth Client:

```
Name: Next.js App

Authorized JavaScript origins:
- http://localhost:3000
- https://your-domain.com
- https://your-domain.pages.dev (for Cloudflare Pages)

Authorized redirect URIs:
- http://localhost:3000/api/auth/callback/google
- https://your-domain.com/api/auth/callback/google
- https://your-domain.pages.dev/api/auth/callback/google
```

4. Click **"Create"**

### Save Your Credentials:

You'll see:
```
Client ID: 123456789-abc123.apps.googleusercontent.com
Client Secret: GOCSPX-abc123_example
```

**⚠️ IMPORTANT: Save these immediately!**

---

## Step 5: Configure Environment Variables

### Local Development (.env.local):

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```bash
# Google OAuth
GOOGLE_CLIENT_ID=123456789-abc123.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-abc123_example

# NextAuth
NEXTAUTH_SECRET=$(openssl rand -base64 32)
NEXTAUTH_URL=http://localhost:3000
```

### Generate NEXTAUTH_SECRET:

```bash
openssl rand -base64 32
```

Paste the output into `.env.local`

---

## Step 6: Configure Production (Cloudflare)

### Set Cloudflare Secrets:

```bash
# Set Google OAuth credentials
wrangler secret put GOOGLE_CLIENT_ID
# Paste: 123456789-abc123.apps.googleusercontent.com

wrangler secret put GOOGLE_CLIENT_SECRET
# Paste: GOCSPX-abc123_example

# Set NextAuth secret
wrangler secret put NEXTAUTH_SECRET
# Paste: output from: openssl rand -base64 32
```

### Set Environment Variables (non-secret):

In Cloudflare dashboard:
1. Go to Workers & Pages → Your App → Settings → Environment Variables
2. Add:
   - `NEXTAUTH_URL` = `https://your-domain.pages.dev`

---

## Step 7: Test Authentication

### Start Development Server:

```bash
npm run dev
```

### Test Sign-In Flow:

1. Navigate to: http://localhost:3000/dashboard/signin
2. Click **"Continue with Google"**
3. Select your Google account
4. Grant permissions
5. Should redirect to `/dashboard` (or your configured callback)

### Debug Issues:

Enable NextAuth debug mode in `.env.local`:

```bash
NEXTAUTH_DEBUG=true
```

Check logs for auth errors.

---

## Step 8: Implement Protected Routes

### Server Component (app/dashboard/page.tsx):

```typescript
import { getRequiredSession } from '@/lib/auth-utils';

export default async function DashboardPage() {
  const session = await getRequiredSession();

  return (
    <div>
      <h1>Welcome, {session.user.name}!</h1>
      <p>Email: {session.user.email}</p>
    </div>
  );
}
```

### Client Component:

```typescript
'use client';

import { useSession } from 'next-auth/react';
import { SignOutButton } from '@/components/auth/SignOutButton';

export default function UserProfile() {
  const { data: session, status } = useSession();

  if (status === 'loading') return <div>Loading...</div>;
  if (!session) return <div>Not authenticated</div>;

  return (
    <div>
      <h2>{session.user.name}</h2>
      <p>{session.user.email}</p>
      <SignOutButton />
    </div>
  );
}
```

### API Route (app/api/user/route.ts):

```typescript
import { getRequiredSession } from '@/lib/auth-utils';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await getRequiredSession();

  return NextResponse.json({
    user: session.user,
  });
}
```

---

## Security Best Practices

### 1. Rotate Secrets Regularly

```bash
# Generate new NEXTAUTH_SECRET every 90 days
openssl rand -base64 32

# Update in Cloudflare and redeploy
wrangler secret put NEXTAUTH_SECRET
```

### 2. Restrict OAuth Scopes

Only request scopes you need:
- ✅ `userinfo.email` - User's email
- ✅ `userinfo.profile` - Name and photo
- ❌ Don't request calendar, drive, etc. unless needed

### 3. Whitelist Authorized Domains

In Google Cloud Console:
1. Go to OAuth consent screen
2. Add only domains you control to "Authorized domains"

### 4. Use HTTPS in Production

NextAuth requires HTTPS in production:
```bash
NEXTAUTH_URL=https://your-domain.com  # ✅ HTTPS
# NOT: http://your-domain.com  # ❌ HTTP (will fail)
```

### 5. Implement CSRF Protection

NextAuth includes CSRF protection by default. Don't disable:

```typescript
// ❌ DON'T DO THIS
cookies: {
  csrfToken: {
    name: 'next-auth.csrf-token',
    options: {
      sameSite: 'none', // ❌ Disables CSRF protection
    },
  },
}

// ✅ Keep default (lax or strict)
```

### 6. Session Security

```typescript
// auth.config.ts
session: {
  strategy: 'jwt',
  maxAge: 30 * 24 * 60 * 60, // 30 days
  updateAge: 24 * 60 * 60,   // Refresh every 24 hours
},
```

---

## Troubleshooting

### Error: "redirect_uri_mismatch"

**Cause**: Redirect URI not configured in Google Console

**Fix**:
1. Go to Google Cloud Console → Credentials
2. Edit OAuth 2.0 Client ID
3. Add exact redirect URI:
   - `http://localhost:3000/api/auth/callback/google` (dev)
   - `https://your-domain.com/api/auth/callback/google` (prod)

### Error: "idpiframe_initialization_failed"

**Cause**: Third-party cookies blocked

**Fix**: Enable third-party cookies in browser settings (or test in incognito)

### Error: "Access blocked: This app's request is invalid"

**Cause**: OAuth consent screen not configured

**Fix**: Complete Step 3 (OAuth consent screen)

### Error: "403: access_denied"

**Cause**: User not added as test user (for External apps in development)

**Fix**:
1. Google Cloud Console → OAuth consent screen
2. Add user email to "Test users"

### Session Not Persisting

**Cause**: Missing `NEXTAUTH_SECRET`

**Fix**:
```bash
# Generate secret
openssl rand -base64 32

# Add to .env.local
NEXTAUTH_SECRET=<generated-secret>
```

---

## User Roles and Permissions

### Assign Roles on Sign-In

Edit `auth.config.ts`:

```typescript
async signIn({ user, account, profile }) {
  // Example: Assign role based on email domain
  const emailDomain = user.email?.split('@')[1];

  if (emailDomain === 'yourcompany.com') {
    user.role = 'admin';
  } else if (emailDomain === 'partner.com') {
    user.role = 'partner';
  } else {
    user.role = 'user';
  }

  return true;
},
```

### Check Roles in Routes

```typescript
import { requireAdmin } from '@/lib/auth-utils';

export default async function AdminPage() {
  await requireAdmin(); // Redirects non-admins

  return <div>Admin Dashboard</div>;
}
```

---

## Migration from Firebase Auth

If migrating from Firebase Authentication:

1. Export users from Firebase
2. Map Firebase UIDs to Google emails
3. On first NextAuth sign-in, link accounts
4. Gradually migrate users

---

## Next Steps

1. ✅ Complete Google Cloud setup (Steps 1-4)
2. ✅ Configure environment variables (Step 5)
3. ✅ Test authentication locally (Step 7)
4. ✅ Deploy to production (Step 6)
5. ⬜ Add role-based access control (see RBAC docs)
6. ⬜ Implement session monitoring
7. ⬜ Add multi-factor authentication (optional)

---

## Resources

- [NextAuth.js Docs](https://next-auth.js.org/)
- [Google Identity Platform](https://cloud.google.com/identity-platform)
- [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
- [NextAuth Google Provider](https://next-auth.js.org/providers/google)

---

**Last Updated**: 2025-11-07
**Version**: 1.0.0
**Maintainer**: Engineering Team
