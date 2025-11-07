/**
 * NextAuth.js v5 Configuration
 * Google Identity Platform Integration
 *
 * @see https://next-auth.js.org/configuration
 * @see https://authjs.dev/getting-started/providers/google
 */

import NextAuth, { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import { JWT } from 'next-auth/jwt';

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
  ],

  pages: {
    signIn: '/dashboard/signin',
    error: '/dashboard/signin',
    signOut: '/dashboard/signin',
  },

  callbacks: {
    async signIn({ user, account, profile }) {
      // Add custom sign-in logic here
      // Example: Check if user email is in allowed list
      if (!user.email) {
        return false;
      }

      // Example: Domain whitelist
      // const allowedDomains = ['yourcompany.com'];
      // const emailDomain = user.email.split('@')[1];
      // if (!allowedDomains.includes(emailDomain)) {
      //   return false;
      // }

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
