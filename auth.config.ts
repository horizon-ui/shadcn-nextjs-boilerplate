/**
 * NextAuth.js v5 Configuration
 * Google Identity Platform Integration
 *
 * @see https://next-auth.js.org/configuration
 * @see https://authjs.dev/getting-started/providers/google
 */

import NextAuth, { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import GitHub from 'next-auth/providers/github';
import Microsoft from 'next-auth/providers/microsoft-entra-id';
import Credentials from 'next-auth/providers/credentials';
import { JWT } from 'next-auth/jwt';
import { verifyUserCredentials, upsertOAuthUser } from './lib/user-store';
import { validatePasswordStrength } from './lib/password';

// Extend NextAuth types
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      role?: string;
    };
    correlationId?: string;
  }

  interface User {
    id: string;
    role?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role?: string;
    correlationId?: string;
  }
}

export const authConfig: NextAuthConfig = {
  providers: [
    // Google OAuth
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),

    // GitHub OAuth
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),

    // Microsoft OAuth
    Microsoft({
      clientId: process.env.MICROSOFT_CLIENT_ID!,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET!,
      tenantId: process.env.MICROSOFT_TENANT_ID || 'common',
    }),

    // Email/Password Authentication
    Credentials({
      name: 'credentials',
      credentials: {
        email: {
          label: 'Email',
          type: 'email',
          placeholder: 'user@example.com',
        },
        password: {
          label: 'Password',
          type: 'password',
        },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await verifyUserCredentials(
          credentials.email as string,
          credentials.password as string
        );

        if (!user) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],

  pages: {
    signIn: '/dashboard/signin',
    error: '/dashboard/signin',
    signOut: '/dashboard/signin',
  },

  callbacks: {
    async signIn({ user, account, profile }) {
      // Validate email
      if (!user.email) {
        return false;
      }

      // Handle OAuth providers (Google, GitHub, Microsoft)
      if (account?.provider && account.provider !== 'credentials') {
        try {
          // Create or update user in store
          const storedUser = await upsertOAuthUser({
            email: user.email,
            name: user.name || undefined,
            image: user.image || undefined,
            provider: account.provider as 'google' | 'github' | 'microsoft',
            providerId: account.providerAccountId,
          });

          // Assign role based on email domain
          const emailDomain = user.email.split('@')[1];
          if (emailDomain === 'yourcompany.com') {
            user.role = 'admin';
          } else if (emailDomain === 'partner.com') {
            user.role = 'super_admin';
          } else {
            user.role = storedUser.role;
          }

          // Update user ID to match stored user
          user.id = storedUser.id;
        } catch (error) {
          console.error('Error upserting OAuth user:', error);
          return false;
        }
      }

      return true;
    },

    async jwt({ token, user, account, trigger, session }) {
      // Initial sign in
      if (user) {
        token.id = user.id;
        token.role = user.role || 'user';
        token.correlationId = crypto.randomUUID();
      }

      // Update token on session update
      if (trigger === 'update' && session) {
        token = { ...token, ...session };
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.correlationId = token.correlationId;
      }
      return session;
    },

    async redirect({ url, baseUrl }) {
      // Redirect to dashboard after sign in
      if (url.startsWith('/')) return `${baseUrl}${url}`;
      if (new URL(url).origin === baseUrl) return url;
      return `${baseUrl}/dashboard`;
    },
  },

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  events: {
    async signIn({ user, account, profile }) {
      // Log sign in events
      console.log(`User signed in: ${user.email}`);

      // Send to analytics
      // trackEvent('user_signin', { userId: user.id });
    },

    async signOut({ token }) {
      // Log sign out events
      console.log(`User signed out: ${token.email}`);
    },
  },

  debug: process.env.NODE_ENV === 'development',

  secret: process.env.NEXTAUTH_SECRET!,
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
