import { z, ZodError, ZodTypeAny } from "zod";

/**
 * A typed validation error that carries an HTTP 422 status and the flattened
 * field errors. API route handlers can catch this and translate it into a
 * JSON error response.
 */
export class ValidationError extends Error {
  readonly status = 422 as const;
  readonly fieldErrors: Record<string, string[]>;

  constructor(error: ZodError) {
    super("Validation failed");
    this.name = "ValidationError";
    this.fieldErrors = error.flatten().fieldErrors as Record<string, string[]>;
  }
}

/**
 * Validate `data` against `schema`. Returns the parsed, typed value on success
 * or throws a {@link ValidationError} (HTTP 422) on failure.
 */
export function parseOrThrow<T extends ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError(result.error);
  }
  return result.data;
}
