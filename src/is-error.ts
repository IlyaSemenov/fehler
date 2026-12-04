/**
 * Returns whether the value is an error.
 *
 * Uses `Error.isError` where the runtime has it, which also recognizes errors from other realms, and `instanceof Error` elsewhere.
 */
export function isError(value: unknown): value is Error {
  return typeof Error.isError === "function" ? Error.isError(value) : value instanceof Error
}
