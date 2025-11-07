/**
 * Microsoft Sign In Button
 * Uses NextAuth.js Microsoft Entra ID Provider
 */

'use client';

import { signIn } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

interface MicrosoftSignInButtonProps {
  callbackUrl?: string;
  className?: string;
}

export function MicrosoftSignInButton({
  callbackUrl = '/dashboard',
  className,
}: MicrosoftSignInButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleSignIn = async () => {
    try {
      setIsLoading(true);
      await signIn('microsoft-entra-id', {
        callbackUrl,
        redirect: true,
      });
    } catch (error) {
      console.error('Sign in error:', error);
      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={handleSignIn}
      disabled={isLoading}
      variant="outline"
      className={className}
      type="button"
    >
      {isLoading ? (
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
          <span>Signing in...</span>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <svg className="h-5 w-5" viewBox="0 0 23 23" fill="currentColor">
            <path d="M11 11H0V0h11v11z" fill="#f25022" />
            <path d="M23 11H12V0h11v11z" fill="#00a4ef" />
            <path d="M11 23H0V12h11v11z" fill="#7fba00" />
            <path d="M23 23H12V12h11v11z" fill="#ffb900" />
          </svg>
          <span>Continue with Microsoft</span>
        </div>
      )}
    </Button>
  );
}
