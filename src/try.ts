import type { NamedErrorsOnly } from "./error-name"

/**
 * Returns the result of `fn`.
 * If `fn` throws, passes the thrown value to `onThrow` and returns its result.
 * It catches only what `fn` throws synchronously, so a function that returns a promise, whose rejection would not reach `onThrow`, is a type error: handle the rejection with the `.catch` of the promise instead.
 *
 * Use it to turn an exception that is an expected outcome, such as `new URL` failing on user input, into an error value.
 * `onThrow` must return an error with a literal name, such as an error of a class that `defineError` returns, and may rethrow what it does not expect, so that it propagates as an exception.
 */
export function trySync<T, E extends Error = never>(
  fn: () => T & SyncResult<T>,
  onThrow: (thrown: unknown) => E & NamedErrorsOnly<E>,
): T | E {
  // `onThrow` has no default, which would turn bugs into values: contributing/decisions/exceptions/try-sync.md
  try {
    return fn()
  } catch (thrown) {
    return onThrow(thrown)
  }
}

/**
 * Type that a result of the function of {@link trySync} other than a promise satisfies, and that rejects a promise with a type error.
 *
 * It accepts `any`, such as the result of `JSON.parse`, which may not be a promise.
 */
export type SyncResult<T> = 0 extends 1 & T
  ? unknown
  : [Extract<T, PromiseLike<unknown>>] extends [never]
    ? unknown
    : { "trySync catches only synchronous exceptions: use the .catch of the promise": never }
