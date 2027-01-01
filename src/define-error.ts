/** Options of a constructed error: its `cause` and a message that replaces the default one. */
export interface DefinedErrorOptions extends ErrorOptions {
  /** Message of this error instead of the default message of its class. */
  message?: string
}

// The native `name` rather than a tag of its own: contributing/decisions/errors/literal-name.md
/** Error whose `name` has a literal type, which discriminates it in a union of errors. */
export type NamedError<Name extends string> = Error & { readonly name: Name }

/** Named error that carries typed data. */
export type DataError<Name extends string, Data> = NamedError<Name> & {
  /** Data passed to the constructor, `undefined` when it was omitted, even if the message function has a default for it. */
  readonly data: Data
}

// Each form is an overload, so that a class is assignable to `abstract new (...args: never[]) => Error`, and the last signature takes either, so that `ConstructorParameters` gives both; its options accept `undefined`, as the overloads do under `exactOptionalPropertyTypes`: contributing/decisions/errors/constructor-overloads.md

/** Class of named errors without data, returned by {@link defineError} for a static message or a {@link ComputedMessage}. */
export interface NamedErrorClass<Name extends string> {
  new (options?: DefinedErrorOptions): NamedError<Name>
  new (message: string | undefined, options?: ErrorOptions): NamedError<Name>
  new (
    ...args:
      | [options?: DefinedErrorOptions]
      | [message: string | undefined, options?: ErrorOptions | undefined]
  ): NamedError<Name>
}

// contributing/decisions/errors/required-message.md
/** Class of named errors without data whose constructor requires a message, returned by {@link defineError} without a default message or with one that may be `undefined`. */
export interface RequiredMessageErrorClass<Name extends string> {
  new (message: string, options?: ErrorOptions): NamedError<Name>
  new (options: DefinedErrorOptions & { message: string }): NamedError<Name>
  new (
    ...args:
      | [message: string, options?: ErrorOptions | undefined]
      | [options: DefinedErrorOptions & { message: string }]
  ): NamedError<Name>
}

// The options accept `undefined`, as optional parameters do, so that a tuple of the arguments may hold it under `exactOptionalPropertyTypes`.
/** Class of named errors with data, returned by {@link defineError} for a message function with the parameters `Params`. */
export interface DataErrorClass<Name extends string, Params extends unknown[]> {
  new (
    ...args: [...data: Params, options?: DefinedErrorOptions | undefined]
  ): DataError<Name, Params[0]>
}

// An object rather than a bare function, which the runtime could not tell from a function of the data: contributing/decisions/errors/computed-message.md
/** Default message of errors without data that is computed when an error is created, such as a translation into the language of the current user. */
export interface ComputedMessage {
  /** Returns the message of an error, called once for each error created without a message of its own. */
  message: () => string
}

// contributing/decisions/errors/message-function-of-one-parameter.md
/**
 * Type that a message function of exactly one parameter of a known type, possibly optional, satisfies, and that rejects other functions with a type error.
 *
 * The constructor takes the options after the data, so a function of no parameters or of more parameters would make the options ambiguous.
 * Pass a function of no parameters as a {@link ComputedMessage} instead.
 * The type also rejects a parameter of the type `never`, which an unannotated parameter of a function written in the call, such as `(x) => String(x)`, gets.
 * For a function written in the call with a default parameter, annotate the parameter as well, such as `(attempt: number = 1) => String(attempt)`.
 */
export type ValidMessageFunction<Message extends (...args: never[]) => string> =
  Parameters<Message> extends []
    ? { "A message function without parameters must be passed as { message: () => string }": never }
    : // TypeScript checks the constraint `(...args: never[]) => string` itself in place of an argument that does not fit it or has unannotated parameters, so the reason names every requirement.
      [Parameters<Message>[number]] extends [never]
      ? { "The message function must take one annotated parameter and return a string": never }
      : [Parameters<Message>["length"]] extends [0 | 1]
        ? unknown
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
 * To compute the message when an error is created, such as to translate it into the language of the current user, pass a {@link ComputedMessage}:
 *
 * ```ts
 * class UserBlockedError extends defineError("UserBlockedError", {
 *   message: () => t("User is blocked."),
 * }) {}
 * ```
 *
 * The constructor takes a message that replaces the default one, followed by optional `ErrorOptions`, as `new Error` does, or {@link DefinedErrorOptions} alone:
 *
 * ```ts
 * new NotFoundError("Project was deleted.", { cause })
 * new NotFoundError({ cause })
 * ```
 */
export function defineError<Name extends string>(
  name: Name,
  message: string | ComputedMessage,
): NamedErrorClass<Name>

/**
 * Defines a base class of errors with the given `name` whose constructor requires a message, since the default message is omitted or may be `undefined`.
 *
 * Pass the message as the first argument, as to `new Error`, or in the `message` of {@link DefinedErrorOptions}:
 *
 * ```ts
 * class OrderRejectedError extends defineError("OrderRejectedError") {}
 *
 * new OrderRejectedError("The store is closed on Sundays.")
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
 *
 * The data may be omitted only when the parameter of the message function is optional.
 */
export function defineError<Name extends string, Message extends (...args: never[]) => string>(
  name: Name,
  message: Message & ValidMessageFunction<Message>,
): DataErrorClass<Name, Parameters<Message>>

export function defineError(
  name: string,
  message?: string | ComputedMessage | ((data: unknown) => string),
): NamedErrorClass<string> | RequiredMessageErrorClass<string> | DataErrorClass<string, [unknown]> {
  const hasData = typeof message === "function"
  const getDefaultMessage =
    typeof message === "object"
      ? () => message.message()
      : typeof message === "function"
        ? message
        : () => message

  // A class to extend, whose message a function builds from the data: contributing/decisions/errors/base-class-to-extend.md, contributing/decisions/errors/message-function.md
  // It has neither `fingerprint` nor `toJSON`: contributing/decisions/errors/no-fingerprint.md, contributing/decisions/errors/no-to-json.md
  const DefinedError = class extends Error {
    declare readonly data: unknown

    constructor(...args: unknown[]) {
      // The definition decides what the arguments mean: contributing/decisions/errors/constructor-arguments.md
      const [data, ownMessage, options] = (
        hasData
          ? // The data is never inspected, so that data of any shape cannot be taken for the options.
            [args[0], (args[1] as DefinedErrorOptions | undefined)?.message, args[1]]
          : typeof args[0] === "string" || args[0] === undefined
            ? // As in `new Error`, a `message` property of the options after a message is ignored.
              [undefined, args[0], args[1]]
            : [undefined, (args[0] as DefinedErrorOptions).message, args[0]]
      ) as [unknown, string | undefined, ErrorOptions | undefined]
      // The options go to Error as they are, so that a missing cause stays missing as in a native error.
      super(ownMessage ?? getDefaultMessage(data), options)
      // An own property, unlike one of the prototype, starts the stack of a subclass instance with the name in Bun.
      // It is not enumerable, as the name of a native error: contributing/decisions/errors/name-on-the-instance.md
      Object.defineProperty(this, "name", { value: name, writable: true, configurable: true })
      if (hasData) {
        // One property, so that the data cannot clash with the members of `Error`: contributing/decisions/errors/data-property.md
        this.data = data
      }
    }
  }
  Object.defineProperty(DefinedError, "name", { value: name })
  return DefinedError
}
