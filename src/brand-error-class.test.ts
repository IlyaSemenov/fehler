import { describe, expect, test } from "bun:test"

import { brandErrorClass } from "./brand-error-class"
import { defineError } from "./define-error"

/** Defines the errors of a library with a copy of fehler, as each copy of the library does. */
function defineLibraryErrors(brand: typeof brandErrorClass) {
  class RetryError extends brand(Error, "my-queue.RetryError") {
    override readonly name: string = "RetryError"
    readonly delay: number

    constructor(message: string, options: ErrorOptions & { delay: number }) {
      super(message, options)
      this.delay = options.delay
    }
  }
  class RateLimitError extends brand(RetryError, "my-queue.RateLimitError") {}
  class MaintenanceError extends RetryError {}
  class BatchError extends brand(AggregateError, "my-queue.BatchError") {}
  class JobNotFoundError extends brand(
    defineError("JobNotFoundError", (id: number) => `Job ${id} not found.`),
    "my-queue.JobNotFoundError",
  ) {}
  return { RetryError, RateLimitError, MaintenanceError, BatchError, JobNotFoundError }
}

const { RetryError, RateLimitError, MaintenanceError, BatchError, JobNotFoundError } =
  defineLibraryErrors(brandErrorClass)

// The query makes Bun load a second instance of the module, as of another installed copy of fehler.
const fehlerCopyPath = "./brand-error-class.ts?copy"
const fehlerCopy = (await import(fehlerCopyPath)) as typeof import("./brand-error-class")
const copy = defineLibraryErrors(fehlerCopy.brandErrorClass)

describe("an error of a branded class", () => {
  test("is constructed as an error of the base class, with the fields of the class", () => {
    const cause = new Error("Too many requests.")
    const error = new RetryError("Try later.", { delay: 5, cause })
    expect(error).toBeInstanceOf(RetryError)
    expect(error).toBeInstanceOf(Error)
    expect(Error.isError(error)).toBe(true)
    expect(error.message).toBe("Try later.")
    expect(error.cause).toBe(cause)
    expect(error.delay).toBe(5)
  })

  test("keeps the errors of an AggregateError", () => {
    const failure = new Error("Item failed.")
    const error = new BatchError([failure], "Batch failed.")
    expect(error).toBeInstanceOf(AggregateError)
    expect(error.errors).toEqual([failure])
  })

  test("keeps the name, the data, and the start of the stack of a class of defineError", () => {
    const error = new JobNotFoundError(42)
    expect(error.name).toBe("JobNotFoundError")
    expect(error.data).toBe(42)
    expect(error.stack).toStartWith("JobNotFoundError: Job 42 not found.\n")
  })

  // Other versions of fehler, and libraries that set and check the brand themselves, rely on its format.
  test("has the brand as an own property that is not enumerable, with the key in the symbol registry", () => {
    const error = new RetryError("Try later.", { delay: 5 })
    expect(Object.getOwnPropertyDescriptor(error, Symbol.for("my-queue.RetryError"))).toEqual({
      value: true,
      enumerable: false,
      writable: false,
      configurable: false,
    })
  })
})

describe("instanceof with a branded class", () => {
  test("recognizes an instance from another copy of the same class", () => {
    expect(copy.RetryError).not.toBe(RetryError)
    expect(new copy.RetryError("Try later.", { delay: 5 }) instanceof RetryError).toBe(true)
    expect(new RetryError("Try later.", { delay: 5 }) instanceof copy.RetryError).toBe(true)
    expect(new copy.BatchError([]) instanceof BatchError).toBe(true)
    expect(new copy.JobNotFoundError(42) instanceof JobNotFoundError).toBe(true)
  })

  test("does not recognize an error of another class", () => {
    expect(new copy.BatchError([]) instanceof RetryError).toBe(false)
    expect(new BatchError([]) instanceof RetryError).toBe(false)
    expect(new Error("Failed.") instanceof RetryError).toBe(false)
  })

  test("recognizes an error of a branded class that extends it, but not the other way around", () => {
    const rateLimit = new copy.RateLimitError("Too many requests.", { delay: 5 })
    expect(rateLimit instanceof RateLimitError).toBe(true)
    expect(rateLimit instanceof RetryError).toBe(true)
    expect(new copy.RetryError("Try later.", { delay: 5 }) instanceof RateLimitError).toBe(false)
  })

  test("recognizes an error of a subclass without a brand", () => {
    expect(new MaintenanceError("Closed.", { delay: 5 }) instanceof RetryError).toBe(true)
    expect(new copy.MaintenanceError("Closed.", { delay: 5 }) instanceof RetryError).toBe(true)
  })

  test("limits an unbranded subclass to its own instances", () => {
    expect(new MaintenanceError("Closed.", { delay: 5 }) instanceof MaintenanceError).toBe(true)
    expect(new RetryError("Try later.", { delay: 5 }) instanceof MaintenanceError).toBe(false)
    expect(new copy.MaintenanceError("Closed.", { delay: 5 }) instanceof MaintenanceError).toBe(
      false,
    )
  })

  test("recognizes a subclass prototype through the prototype chain", () => {
    expect(MaintenanceError.prototype instanceof RetryError).toBe(true)
  })

  test("rejects primitives and unrelated objects without the brand", () => {
    for (const value of [undefined, null, "RetryError", 42, {}, () => {}]) {
      expect((value as unknown) instanceof RetryError).toBe(false)
    }
  })

  test("recognizes a proxy of an error, but not a proxy that has every property", () => {
    const error = new copy.RetryError("Try later.", { delay: 5 })
    expect(new Proxy(error, {}) instanceof RetryError).toBe(true)
    expect(new Proxy({}, { get: () => true, has: () => true }) instanceof RetryError).toBe(false)
  })

  test("lets an exception of a proxy trap propagate", () => {
    const value = new Proxy(
      {},
      {
        getOwnPropertyDescriptor() {
          throw new Error("Trap failed.")
        },
      },
    )
    expect(() => value instanceof RetryError).toThrow("Trap failed.")
  })
})
