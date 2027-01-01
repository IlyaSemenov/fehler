import { brandErrorClass } from "./brand-error-class"
import {
  type ComputedMessage,
  type DataErrorClass,
  defineError,
  type NamedErrorClass,
  type RequiredMessageErrorClass,
  type ValidMessageFunction,
} from "./define-error"

/**
 * Defines a base class of errors of a library with the given `name` and default message, as {@link defineError} does, and brands it.
 *
 * `instanceof` then recognizes the errors of every copy of the library in the process, so do not change the names of the package and of the error between versions.
 *
 * ```ts
 * class QueueClosedError extends defineBrandedError(
 *   "my-queue",
 *   "QueueClosedError",
 *   "Queue is closed.",
 * ) {}
 * ```
 *
 * It is a shorthand for {@link brandErrorClass} with the key `` `${packageName}.${name}` ``, whose other rules apply here too.
 */
export function defineBrandedError<Name extends string>(
  packageName: string,
  name: Name,
  message: string | ComputedMessage,
): NamedErrorClass<Name>

/**
 * Defines a base class of errors of a library whose constructor requires a message, as {@link defineError} does without a default message, and brands it.
 *
 * `instanceof` then recognizes the errors of every copy of the library in the process, so do not change the names of the package and of the error between versions.
 *
 * ```ts
 * class JobRejectedError extends defineBrandedError("my-queue", "JobRejectedError") {}
 *
 * new JobRejectedError("The payload is too large.")
 * ```
 *
 * It is a shorthand for {@link brandErrorClass} with the key `` `${packageName}.${name}` ``, whose other rules apply here too.
 */
export function defineBrandedError<Name extends string>(
  packageName: string,
  name: Name,
  message?: string,
): RequiredMessageErrorClass<Name>

/**
 * Defines a base class of errors of a library with a message built from the error data, which becomes `error.data`, as {@link defineError} does, and brands it.
 *
 * `instanceof` then recognizes the errors of every copy of the library in the process, so do not change the names of the package and of the error between versions.
 *
 * ```ts
 * class JobNotFoundError extends defineBrandedError(
 *   "my-queue",
 *   "JobNotFoundError",
 *   (id: number) => `Job ${id} not found.`,
 * ) {}
 * ```
 *
 * It is a shorthand for {@link brandErrorClass} with the key `` `${packageName}.${name}` ``, whose other rules apply here too.
 */
export function defineBrandedError<
  Name extends string,
  Message extends (...args: never[]) => string,
>(
  packageName: string,
  name: Name,
  message: Message & ValidMessageFunction<Message>,
): DataErrorClass<Name, Parameters<Message>>

export function defineBrandedError(
  packageName: string,
  name: string,
  message?: string | ComputedMessage | ((data: unknown) => string),
): NamedErrorClass<string> | RequiredMessageErrorClass<string> | DataErrorClass<string, [unknown]> {
  // No overload of `defineError` takes the full union of message types.
  const base = defineError(name, message as string)
  // The package name comes first in the key, since unrelated libraries define errors of one name: contributing/decisions/errors/brands-of-library-errors.md
  return brandErrorClass(base, `${packageName}.${name}`)
}
