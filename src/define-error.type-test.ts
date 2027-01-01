import { describe, expectTypeOf, test } from "bun:test"

import {
  type DefinedErrorOptions,
  defineError,
  type NamedError,
  type NamedErrorClass,
} from "./define-error"

describe("defineError", () => {
  test("gives the error a literal name", () => {
    class NotFoundError extends defineError("NotFoundError", "Not found.") {}
    expectTypeOf(new NotFoundError().name).toEqualTypeOf<"NotFoundError">()
    expectTypeOf(new NotFoundError()).toExtend<NamedError<"NotFoundError">>()
  })

  test("takes a message and options or options alone for an error with a static message", () => {
    class NotFoundError extends defineError("NotFoundError", "Not found.") {}
    new NotFoundError()
    new NotFoundError("Gone.")
    new NotFoundError("Gone.", { cause: new Error() })
    new NotFoundError(undefined, { cause: new Error() })
    new NotFoundError({ message: "Gone.", cause: new Error() })
    expectTypeOf<ConstructorParameters<typeof NotFoundError>>().toEqualTypeOf<
      | [options?: DefinedErrorOptions]
      | [message: string | undefined, options?: ErrorOptions | undefined]
    >()
    // @ts-expect-error The message is passed either first or in the options alone.
    new NotFoundError("Gone.", { message: "Gone." })
    // @ts-expect-error An error with a static message has no data.
    new NotFoundError(42)
    // @ts-expect-error An error with a static message has no data.
    void new NotFoundError().data
  })

  test("takes the same constructor arguments for computed and static messages", () => {
    expectTypeOf(defineError("ClosedError", { message: () => "Closed." })).toEqualTypeOf<
      NamedErrorClass<"ClosedError">
    >()
    // @ts-expect-error A function of the data is passed without the object.
    defineError("ClosedError", { message: (id: string) => `Closed ${id}.` })
    // @ts-expect-error A static message is passed without the object.
    defineError("ClosedError", { message: "Closed." })
  })

  test("requires a message for an error without a default message", () => {
    class OrderRejectedError extends defineError("OrderRejectedError") {}
    new OrderRejectedError("The store is closed on Sundays.")
    new OrderRejectedError("The store is closed on Sundays.", { cause: new Error() })
    new OrderRejectedError({ message: "The store is closed on Sundays.", cause: new Error() })
    expectTypeOf(new OrderRejectedError("Rejected.")).toExtend<NamedError<"OrderRejectedError">>()
    expectTypeOf<ConstructorParameters<typeof OrderRejectedError>>().toEqualTypeOf<
      | [message: string, options?: ErrorOptions | undefined]
      | [options: DefinedErrorOptions & { message: string }]
    >()
    // @ts-expect-error The message is required.
    new OrderRejectedError()
    // @ts-expect-error The message is required.
    new OrderRejectedError(undefined, { cause: new Error() })
    // @ts-expect-error The message is required.
    new OrderRejectedError({ cause: new Error() })
    // @ts-expect-error The message is passed either first or in the options alone.
    new OrderRejectedError("Rejected.", { message: "Rejected." })
    // @ts-expect-error An error without a message has no data.
    void new OrderRejectedError("Rejected.").data
  })

  test("allows the constructor options to be omitted for an empty default message", () => {
    class CancelledError extends defineError("CancelledError", "") {}
    new CancelledError()
    new CancelledError({ cause: new Error() })
  })

  test("requires a message for a default message that may be undefined", () => {
    const defaultMessage = undefined as string | undefined
    class OrderRejectedError extends defineError("OrderRejectedError", defaultMessage) {}
    new OrderRejectedError("Rejected.")
    // @ts-expect-error The message is required.
    new OrderRejectedError()
  })

  test("takes the data of the message function and then options", () => {
    class UserNotFoundError extends defineError(
      "UserNotFoundError",
      (id: string) => `User ${id} not found.`,
    ) {}
    expectTypeOf(new UserNotFoundError("42").data).toEqualTypeOf<string>()
    new UserNotFoundError("42", { cause: new Error() })
    // @ts-expect-error The data is required.
    new UserNotFoundError()
    // @ts-expect-error The data has the type of the message function parameter.
    new UserNotFoundError(42)
  })

  test("makes the data optional for an optional parameter", () => {
    class ImportError extends defineError(
      "ImportError",
      (file?: string) => `Import${file ? ` of ${file}` : ""} failed.`,
    ) {}
    new ImportError()
    expectTypeOf(new ImportError().data).toEqualTypeOf<string | undefined>()
    class RetryError extends defineError(
      "RetryError",
      (attempt: number = 1) => `Attempt ${attempt} failed.`,
    ) {}
    new RetryError()
    expectTypeOf(new RetryError(2).data).toEqualTypeOf<number | undefined>()
  })

  test("requires the data for a required parameter that accepts undefined", () => {
    class ImportError extends defineError(
      "ImportError",
      (file: string | undefined) => `Import${file ? ` of ${file}` : ""} failed.`,
    ) {}
    new ImportError(undefined)
    new ImportError(undefined, { cause: new Error() })
    expectTypeOf(new ImportError("a.csv").data).toEqualTypeOf<string | undefined>()
    // @ts-expect-error The data is required.
    new ImportError()
    class FailedError extends defineError(
      "FailedError",
      (reason: unknown) => `Failed: ${String(reason)}.`,
    ) {}
    new FailedError(undefined)
    // @ts-expect-error The data is required.
    new FailedError()
  })

  test("gives a class that fits the types of any error class and infers its error", () => {
    const defaultMessage = undefined as string | undefined
    class NotFoundError extends defineError("NotFoundError", "Not found.") {}
    class CancelledError extends defineError("CancelledError", "") {}
    class OrderRejectedError extends defineError("OrderRejectedError") {}
    class MaybeRejectedError extends defineError("MaybeRejectedError", defaultMessage) {}
    class UserNotFoundError extends defineError(
      "UserNotFoundError",
      (id: string) => `User ${id} not found.`,
    ) {}
    class ImportError extends defineError("ImportError", (file?: string) => `Import of ${file}.`) {}
    type ErrorClasses = [
      typeof NotFoundError,
      typeof CancelledError,
      typeof OrderRejectedError,
      typeof MaybeRejectedError,
      typeof UserNotFoundError,
      typeof ImportError,
    ]
    expectTypeOf<ErrorClasses>().toExtend<(abstract new (...args: never[]) => Error)[]>()
    expectTypeOf<ErrorClasses>().toExtend<(abstract new (...args: never) => Error)[]>()
    expectTypeOf<ErrorClasses>().toExtend<(abstract new (...args: any[]) => Error)[]>()
    type ErrorInstanceOf<Class> = Class extends abstract new (...args: never[]) => infer E
      ? E
      : never
    expectTypeOf<ErrorInstanceOf<typeof NotFoundError>>().toEqualTypeOf<NotFoundError>()
    expectTypeOf<ErrorInstanceOf<typeof OrderRejectedError>>().toEqualTypeOf<OrderRejectedError>()
    expectTypeOf<ErrorInstanceOf<typeof UserNotFoundError>>().toEqualTypeOf<UserNotFoundError>()
  })

  test("constructs an error through a union of classes with arguments that every class takes", () => {
    class NotFoundError extends defineError("NotFoundError", "Not found.") {}
    class OrderRejectedError extends defineError("OrderRejectedError") {}
    const flag = Math.random() > 0.5
    const ErrorClass = flag ? NotFoundError : OrderRejectedError
    expectTypeOf(new ErrorClass("Rejected.")).toEqualTypeOf<NotFoundError | OrderRejectedError>()
    const NativeErrorClass = flag ? OrderRejectedError : TypeError
    expectTypeOf(new NativeErrorClass("Rejected.")).toExtend<Error>()
  })

  test("rejects a message function of other than one parameter", () => {
    // @ts-expect-error A function without parameters would take the options for the data.
    defineError("FailedError", () => "Failed.")
    // @ts-expect-error Pass several values as one object.
    defineError("RangeError", (min: number, max: number) => `Out of ${min}..${max}.`)
    // @ts-expect-error The options would be ambiguous with an optional second parameter.
    defineError("RangeError", (min: number, max?: number) => `Out of ${min}..${max}.`)
    // @ts-expect-error The options would be ambiguous with a rest parameter.
    defineError("RangeError", (...bounds: number[]) => `Out of ${bounds.join("..")}.`)
  })

  test("rejects an unannotated parameter of a function written in the call", () => {
    // @ts-expect-error No data would satisfy the parameter.
    defineError("FailedError", reason => String(reason))
  })

  test("tells the reason for rejecting a message function in its type error", () => {
    // The type of the parameter that takes the message function, which the type error shows.
    type Unwrapped = {
      "A message function without parameters must be passed as { message: () => string }": never
    }
    type Arity = { "The message function must take exactly one parameter": never }
    type NoParameters = () => string
    type TwoParameters = (min: number, max: number) => string
    expectTypeOf<Parameters<typeof defineError<"FailedError", NoParameters>>[1]>().toEqualTypeOf<
      NoParameters & Unwrapped
    >()
    expectTypeOf<Parameters<typeof defineError<"RangeError", TwoParameters>>[1]>().toEqualTypeOf<
      TwoParameters & Arity
    >()
    // TypeScript checks the constraint in place of a function with unannotated parameters or another result than a string.
    type Constraint = (...args: never[]) => string
    expectTypeOf<Parameters<typeof defineError<"FailedError", Constraint>>[1]>().toEqualTypeOf<
      Constraint & {
        "The message function must take one annotated parameter and return a string": never
      }
    >()
  })

  test("distinguishes errors of the same shape by name", () => {
    class AError extends defineError("AError", "") {}
    class BError extends defineError("BError", "") {}
    const error = new AError() as AError | BError
    if (error instanceof BError) {
      expectTypeOf(error).toEqualTypeOf<BError>()
    }
    // @ts-expect-error The names differ.
    const b: BError = new AError()
    void b
  })
})
