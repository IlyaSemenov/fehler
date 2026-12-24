import type { InferValue } from "./infer"
import { isError } from "./is-error"

/**
 * Returns the result if it is a value, or throws it unchanged if it is an error.
 *
 * Use it when the caller cannot handle an expected error, such as in a test that needs the value.
 * For a promise, use `promise.then(throwIfError)`.
 */
export function throwIfError<T>(result: Exclude<T, PromiseLike<unknown>>): InferValue<T> {
  // Throws the error itself rather than a wrapper, so that code recognizes it by its class: contributing/decisions/exceptions/throw-if-error.md
  if (isError(result)) {
    throw result
  }
  // TypeScript cannot narrow the generic result to `InferValue<T>` after the `isError` check.
  return result as InferValue<T>
}
