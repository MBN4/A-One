import { NextResponse } from "next/server";
import { ValidationError } from "@/server/validators/parse";
import { HttpError } from "./httpError";

/**
 * Translate a thrown error into a JSON error response with the right status.
 * Error shape is always `{ error: string }` (plus `fields` for validation).
 * Never leaks internal details for unexpected errors.
 */
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof ValidationError) {
    return NextResponse.json(
      { error: err.message, fields: err.fieldErrors },
      { status: err.status }
    );
  }
  if (err instanceof HttpError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("Unhandled API error:", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
