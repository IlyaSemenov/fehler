/** Options of a constructed error: its `cause` and a message that replaces the default one. */
export interface DefinedErrorOptions extends ErrorOptions {
  /** Message of this error instead of the default message of its class. */
  message?: string
}

/** Error whose `name` has a literal type, which discriminates it in a union of errors. */
export type NamedError<Name extends string> = Error & { readonly name: Name }

/** Named error that carries typed data. */
export type DataError<Name extends string, Data> = NamedError<Name> & {
  /** Data passed to the constructor, `undefined` when it was omitted, even if the message function has a default for it. */
  readonly data: Data
}

/** Class of named errors without data, returned by {@link defineError} for a static message. */
export interface NamedErrorClass<Name extends string> {
  new (options?: DefinedErrorOptions): NamedError<Name>
}

/** Class of named errors without data whose constructor requires a message, returned by {@link defineError} without a default message or with one that may be `undefined`. */
export interface RequiredMessageErrorClass<Name extends string> {
  new (options: DefinedErrorOptions & { message: string }): NamedError<Name>
}

/** Class of named errors with data, returned by {@link defineError} for a message function. */
export interface DataErrorClass<Name extends string, Data> {
  new (...args: DataErrorArgs<Data>): DataError<Name, Data>
}

/** Constructor arguments of a {@link DataErrorClass}: the data, optional when it accepts `undefined`, and the options. */
export type DataErrorArgs<Data> = undefined extends Data
  ? [data?: Data, options?: DefinedErrorOptions]
  : [data: Data, options?: DefinedErrorOptions]

/**
 * Type that a message function of exactly one parameter of a known type, possibly optional, satisfies, and that rejects other functions with a type error.
 *
 * The constructor takes the options after the data, so a function of no parameters or of more parameters would make the options ambiguous.
 * It also rejects a parameter of the type `never`, which an unannotated parameter of a function written in the call, such as `(x) => String(x)`, gets.
 * For a function written in the call with a default parameter, annotate the parameter as well, such as `(attempt: number = 1) => String(attempt)`.
 */
export type ValidMessageFunction<Message extends (data: never) => string> = [
  Parameters<Message>["length"],
] extends [0 | 1]
  ? [Parameters<Message>["length"]] extends [0]
    ? { "The message function must take exactly one parameter": never }
    : [Parameters<Message>[0]] extends [never]
      ? { "Annotate the parameter of the message function": never }
      : unknown
  : { "The message function must take exactly one parameter": never }

/**
 * Defines a base class of errors with the given `name` and default message.
 *
 * Extend the returned class to get a class and a type of the same name:
 *
 * ```ts
 * class NotFoundError extends defineError("NotFoundError", "Not found.") {}
 * ```
 *
 * The constructor takes optional {@link DefinedErrorOptions}.
 */
export function defineError<Name extends string>(name: Name, message: string): NamedErrorClass<Name>

/**
 * Defines a base class of errors with the given `name` whose constructor requires a message, since the default message is omitted or may be `undefined`.
 *
 * Pass the message in the {@link DefinedErrorOptions}:
 *
 * ```ts
 * class OrderRejectedError extends defineError("OrderRejectedError") {}
 *
 * new OrderRejectedError({ message: "The store is closed on Sundays." })
 * ```
 */
export function defineError<Name extends string>(
  name: Name,
  message?: string,
): RequiredMessageErrorClass<Name>

/**
 * Defines a base class of errors with the given `name` and a message built from the error data.
 *
 * The constructor takes the data, which becomes `error.data`, and optional {@link DefinedErrorOptions}:
 *
 * ```ts
 * class UserNotFoundError extends defineError(
 *   "UserNotFoundError",
 *   (id: string) => `User ${id} not found.`,
 * ) {}
 *
 * new UserNotFoundError("42").data // "42"
 * ```
 */
export function defineError<Name extends string, Message extends (data: never) => string>(
  name: Name,
  message: Message & ValidMessageFunction<Message>,
): DataErrorClass<Name, Parameters<Message>[0]>

export function defineError(
  name: string,
  message?: string | ((data: unknown) => string),
): NamedErrorClass<string> | RequiredMessageErrorClass<string> | DataErrorClass<string, unknown> {
  const DefinedError = class extends Error {
    declare readonly data: unknown

    constructor(...args: unknown[]) {
      const [data, options] = (typeof message === "function" ? args : [undefined, args[0]]) as [
        unknown,
        DefinedErrorOptions | undefined,
      ]
      // The options go to Error as they are, so that a missing cause stays missing as in a native error.
      super(options?.message ?? (typeof message === "function" ? message(data) : message), options)
      // An own property, unlike one of the prototype, starts the stack of a subclass instance with the name in Bun.
      // It is not enumerable, as the name of a native error.
      Object.defineProperty(this, "name", { value: name, writable: true, configurable: true })
      if (typeof message === "function") {
        this.data = data
      }
    }
  }
  Object.defineProperty(DefinedError, "name", { value: name })
  return DefinedError
}
