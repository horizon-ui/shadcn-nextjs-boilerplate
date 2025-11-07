/**
 * Example Zustand store following the manifest pattern
 * Following the AGENTS_FRONTEND.machine.yaml manifest
 *
 * @see AGENTS_FRONTEND.machine.yaml - data_and_state.client_state
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface ExampleState {
  count: number;
  user: {
    name: string;
    email: string;
  } | null;
}

interface ExampleActions {
  increment: () => void;
  decrement: () => void;
  reset: () => void;
  setUser: (user: { name: string; email: string }) => void;
  clearUser: () => void;
}

type ExampleStore = ExampleState & ExampleActions;

const initialState: ExampleState = {
  count: 0,
  user: null,
};

/**
 * Example Zustand store with best practices:
 * - One store per feature domain
 * - Clear separation of state and actions
 * - Persist with localStorage (optional)
 * - Subscribe to minimal slices in components
 *
 * Usage in components:
 * ```tsx
 * const count = useExampleStore((state) => state.count);
 * const increment = useExampleStore((state) => state.increment);
 * ```
 */
export const useExampleStore = create<ExampleStore>()(
  persist(
    (set) => ({
      ...initialState,

      increment: () => set((state) => ({ count: state.count + 1 })),
      decrement: () => set((state) => ({ count: state.count - 1 })),
      reset: () => set({ count: 0 }),

      setUser: (user) => set({ user }),
      clearUser: () => set({ user: null }),
    }),
    {
      name: 'example-store', // unique name for localStorage key
      storage: createJSONStorage(() => localStorage),
      // Optionally, add Zod validation for persisted data
      // This ensures type safety when loading from localStorage
    }
  )
);
