'use client';

/**
 * RootProviders component with ThemeProvider and TanStack Query
 * Following the AGENTS_FRONTEND.machine.yaml manifest
 *
 * @see AGENTS_FRONTEND.machine.yaml - ref:theme.provider and ref:tanstack_default
 */

import * as React from 'react';
import { ThemeProvider } from 'next-themes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

interface RootProvidersProps {
  children: React.ReactNode;
}

/**
 * RootProviders component that wraps the application with all necessary providers
 *
 * Includes:
 * - ThemeProvider (next-themes) for dark/light mode
 * - QueryClientProvider (TanStack Query) for data fetching
 */
export function RootProviders({ children }: RootProvidersProps) {
  // Create QueryClient with default config
  // ref:tanstack_default
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 300000, // 5 minutes
            gcTime: 1800000, // 30 minutes (formerly cacheTime)
            retry: 2,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </ThemeProvider>
  );
}
