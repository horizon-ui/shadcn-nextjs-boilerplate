'use server';

/**
 * Example server actions following the manifest pattern
 * Following the AGENTS_FRONTEND.machine.yaml manifest
 *
 * @see AGENTS_FRONTEND.machine.yaml - ref:server_action_pattern
 */

import { z } from 'zod';
import { Result, ok, err } from '@/types/result';

// Example input schema with Zod
const ExampleInputSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email format'),
});

type ExampleInput = z.infer<typeof ExampleInputSchema>;

interface ExampleOutput {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

/**
 * Example server action with proper patterns:
 * - "use server" directive at top of file
 * - Zod validation for inputs
 * - Result<T> return type for operational errors
 * - CSRF protection (built into Next.js server actions)
 */
export async function exampleServerAction(
  input: ExampleInput
): Promise<Result<ExampleOutput>> {
  try {
    // Validate input with Zod
    const validationResult = ExampleInputSchema.safeParse(input);

    if (!validationResult.success) {
      return err(new Error(validationResult.error.errors[0]?.message || 'Validation failed'));
    }

    const validatedInput = validationResult.data;

    // Simulate some async operation (database call, API call, etc.)
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Return success result
    return ok({
      id: crypto.randomUUID(),
      name: validatedInput.name,
      email: validatedInput.email,
      createdAt: new Date(),
    });
  } catch (error) {
    // Handle operational errors
    return err(
      error instanceof Error
        ? error
        : new Error('An unexpected error occurred')
    );
  }
}
