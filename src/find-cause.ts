import { isError } from "./is-error"

/**
 * Returns the first error of the given class in the `cause` chain of the value, starting with the value itself.
 *
 * Follows only `cause`, not the `errors` of an `AggregateError`, and stops at the first cause that is not an error and at a cause that repeats.
 */
export function findCause<T extends Error>(
  value: unknown,
  errorClass: abstract new (...args: never) => T,
): T | undefined {
  const seen = new Set<Error>()
  let current = value
  while (isError(current) && !seen.has(current)) {
    if (current instanceof errorClass) {
      return current
    }
    seen.add(current)
    current = current.cause
  }
  return undefined
}
