import { isError } from "./is-error"

/**
 * Returns the first error of the given class in the `cause` chain of the value, starting with the value itself.
 *
 * Follows the chain as {@link findCauseBy} does.
 */
export function findCause<T extends Error>(
  value: unknown,
  errorClass: abstract new (...args: never) => T,
): T | undefined {
  return findCauseBy(value, (error): error is T => error instanceof errorClass)
}

/**
 * Returns the first error in the `cause` chain of the value, starting with the value itself, for which the predicate returns `true`.
 *
 * Follows only `cause`, not the `errors` of an `AggregateError`, and stops at the first cause that is not an error and at a cause that repeats.
 * Calls the predicate at most once for each error, and lets an exception that it throws propagate.
 */
export function findCauseBy<T extends Error>(
  value: unknown,
  predicate: (error: Error) => error is T,
): T | undefined
/**
 * Returns the first error in the `cause` chain of the value, starting with the value itself, for which the predicate returns `true`.
 *
 * Follows only `cause`, not the `errors` of an `AggregateError`, and stops at the first cause that is not an error and at a cause that repeats.
 * Calls the predicate at most once for each error, and lets an exception that it throws propagate.
 */
export function findCauseBy(value: unknown, predicate: (error: Error) => boolean): Error | undefined
export function findCauseBy(
  value: unknown,
  predicate: (error: Error) => boolean,
): Error | undefined {
  // A function of its own, since `findCause` could not tell a predicate from a class: contributing/decisions/matching/find-cause-by.md
  const seen = new Set<Error>()
  let current = value
  while (isError(current) && !seen.has(current)) {
    if (predicate(current)) {
      return current
    }
    seen.add(current)
    current = current.cause
  }
  return undefined
}
