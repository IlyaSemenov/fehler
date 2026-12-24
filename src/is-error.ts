/**
 * Returns whether the value is an error.
 *
 * Recognizes the value by `Error.isError` where the runtime has it, which also recognizes errors from other realms, or by `instanceof Error`.
 */
export function isError(value: unknown): value is Error {
  // `instanceof Error` also where `Error.isError` exists, since Bun's misses a `DOMException` (https://github.com/oven-sh/bun/issues/48579): contributing/decisions/exceptions/is-error.md
  return (typeof Error.isError === "function" && Error.isError(value)) || value instanceof Error
}
