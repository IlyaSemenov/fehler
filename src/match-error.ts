import type { ErrorName, ErrorOfName, NamedErrorsOnly } from "./error-name"

// Typed by the results of the handlers, so that TypeScript infers the types of their parameters: contributing/decisions/matching/handler-types.md
/**
 * Handlers of {@link matchError}: a function for each error name of the union, which returns the result of that name in `R`.
 *
 * A handler with any other name is a type error that lists the allowed names.
 */
export type ErrorHandlers<E extends Error, R> = {
  [Name in keyof R]: Name extends ErrorName<E>
    ? (error: ErrorOfName<E, Name>) => R[Name]
    : { "Use the name of an error of the union": ErrorName<E> }
}

/**
 * Calls the handler of the error name and returns its result.
 *
 * Every error of the union must have a literal name, such as an error of a class that `defineError` returns, and a handler.
 * The handlers may not have other names.
 *
 * Throws the error itself when the handlers have no own handler for its name.
 */
export function matchError<E extends Error, R extends { [Name in ErrorName<E>]: unknown }>(
  error: E & NamedErrorsOnly<E>,
  handlers: ErrorHandlers<E, R>,
): R[keyof R]

export function matchError(error: Error, handlers: Record<string, unknown>): unknown {
  // An own property check keeps inherited members, such as `toString`, from passing for handlers.
  // An error without a handler is thrown rather than given to a fallback: contributing/decisions/matching/named-errors-only.md
  if (!Object.hasOwn(handlers, error.name)) {
    throw error
  }
  return (handlers[error.name] as (error: Error) => unknown)(error)
}
