import { describe, expectTypeOf, test } from "bun:test"

import { type DefinedErrorOptions, defineError, type NamedError } from "./define-error"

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
      [options?: DefinedErrorOptions] | [message: string | undefined, options?: ErrorOptions]
    >()
    // @ts-expect-error The message is passed either first or in the options alone.
    new NotFoundError("Gone.", { message: "Gone." })
    // @ts-expect-error An error with a static message has no data.
    new NotFoundError(42)
    // @ts-expect-error An error with a static message has no data.
    void new NotFoundError().data
  })

  test("requires a message for an error without a default message", () => {
    class OrderRejectedError extends defineError("OrderRejectedError") {}
    new OrderRejectedError("The store is closed on Sundays.")
    new OrderRejectedError("The store is closed on Sundays.", { cause: new Error() })
    new OrderRejectedError({ message: "The store is closed on Sundays.", cause: new Error() })
    expectTypeOf(new OrderRejectedError("Rejected.")).toExtend<NamedError<"OrderRejectedError">>()
    expectTypeOf<ConstructorParameters<typeof OrderRejectedError>>().toEqualTypeOf<
      | [message: string, options?: ErrorOptions]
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

  test("makes the data optional when it accepts undefined", () => {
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
