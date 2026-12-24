import { describe, expectTypeOf, test } from "bun:test"

import { brandErrorClass } from "./brand-error-class"
import { defineError, type NamedErrorClass } from "./define-error"

class RetryError extends brandErrorClass(Error, "my-queue.RetryError") {
  readonly delay: number = 0
}
class RateLimitError extends RetryError {
  readonly limit: number = 0
}
class BatchError extends brandErrorClass(AggregateError, "my-queue.BatchError") {
  readonly indexes: number[] = []
}

describe("brandErrorClass", () => {
  test("returns the type of the base class", () => {
    expectTypeOf(brandErrorClass(Error, "my-queue.Error")).toEqualTypeOf<ErrorConstructor>()
    const base = defineError("JobError", "Job failed.")
    expectTypeOf(brandErrorClass(base, "my-queue.JobError")).toEqualTypeOf<
      NamedErrorClass<"JobError">
    >()
  })

  test("accepts an abstract class, which stays abstract", () => {
    abstract class JobError extends Error {
      abstract readonly retryable: boolean
    }
    const Base = brandErrorClass(JobError, "my-queue.JobError")
    // @ts-expect-error The class is abstract.
    new Base()
  })

  test("rejects a class of values other than errors", () => {
    // @ts-expect-error A date is not an error.
    brandErrorClass(Date, "my-queue.Date")
  })

  test("requires a key", () => {
    // @ts-expect-error The key is not derived from the class.
    brandErrorClass(Error)
  })
})

describe("instanceof with a branded class", () => {
  const error = {} as unknown

  test("narrows to the class", () => {
    if (error instanceof RetryError) {
      expectTypeOf(error).toEqualTypeOf<RetryError>()
    }
  })

  test("narrows to a subclass", () => {
    if (error instanceof RateLimitError) {
      expectTypeOf(error).toEqualTypeOf<RateLimitError>()
    }
  })

  test("narrows a union of errors", () => {
    const result = {} as RetryError | BatchError
    if (result instanceof RetryError) {
      expectTypeOf(result).toEqualTypeOf<RetryError>()
    } else {
      expectTypeOf(result).toEqualTypeOf<BatchError>()
    }
  })

  test("narrows by a union of classes", () => {
    const errorClass = {} as typeof RetryError | typeof BatchError
    if (error instanceof errorClass) {
      expectTypeOf(error).toEqualTypeOf<RetryError | BatchError>()
    }
    expectTypeOf(
      [RetryError, BatchError].some(errorClass => error instanceof errorClass),
    ).toEqualTypeOf<boolean>()
  })
})
