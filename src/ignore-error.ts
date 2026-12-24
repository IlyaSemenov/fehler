import type { NamedErrorsOnly } from "./error-name"
import type { InferValue } from "./infer"
import { isError } from "./is-error"

/**
 * Returns the result if it is a value, or `undefined` if it is an error.
 *
 * Use it when no error of the result matters to the caller, and {@link ignoreErrorOfType} to ignore only some of them.
 * For a promise, use `promise.then(ignoreError)`.
 */
export function ignoreError<T>(result: T & IgnorableResult<T, Error>): InferValue<T> | undefined {
  // A function apart from `ignoreErrorOfType`: contributing/decisions/exceptions/ignore-error.md
  // TypeScript cannot narrow the generic result to `InferValue<T>` after the `isError` check.
  return isError(result) ? undefined : (result as InferValue<T>)
}

/**
 * Creates a function that returns `undefined` for an error of the given classes, and any other value or error unchanged.
 *
 * Pass the function to the `.then` of a promise:
 *
 * ```ts
 * await createAccount(data).then(ignoreErrorOfType(AccountExistsError))
 * ```
 *
 * Each class must have a literal error name, as the classes that `defineError` returns, and the result must be able to contain an error of each.
 */
// `TypeError` and `RangeError` are structurally identical, so ignoring one would also drop the other from the type of the result: contributing/decisions/exceptions/ignore-error.md
export function ignoreErrorOfType<Classes extends ErrorClasses>(
  ...classes: Classes & NamedErrorsOnly<InstanceType<Classes[number]>>
): <T>(
  result: T & IgnorableResult<T, InstanceType<Classes[number]>>,
) => Exclude<T, InstanceType<Classes[number]>> | undefined

export function ignoreErrorOfType(...classes: ErrorClasses): (result: unknown) => unknown {
  return result => (classes.some(errorClass => result instanceof errorClass) ? undefined : result)
}

/**
 * Type that a result whose errors `E` can be ignored satisfies, and that rejects with a type error a promise and a result that cannot contain one of them.
 *
 * It accepts `any` and `unknown`, which may contain any error.
 */
export type IgnorableResult<T, E> = unknown extends T
  ? unknown
  : [Extract<T, PromiseLike<unknown>>] extends [never]
    ? [MissingError<T, E>] extends [never]
      ? unknown
      : { "The result cannot contain this error": MissingError<T, E> }
    : { "Use the .then of the promise": never }

/** Errors of the union `E` that a result of the type `T` cannot contain, neither as they are, nor as a wider or a narrower type. */
type MissingError<T, E> = E extends unknown
  ? E extends T
    ? never
    : [Extract<T, E>] extends [never]
      ? E
      : never
  : never

type ErrorClasses = [ErrorClass, ...ErrorClass[]]

type ErrorClass = abstract new (...args: never) => Error
