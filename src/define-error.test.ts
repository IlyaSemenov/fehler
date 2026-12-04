import { describe, expect, test } from "bun:test"

import { defineError } from "./define-error"

describe("an error with a static message", () => {
  class NotFoundError extends defineError("NotFoundError", "Not found.") {}

  test("is a native error with the name and the message", () => {
    const error = new NotFoundError()
    expect(error).toBeInstanceOf(NotFoundError)
    expect(error).toBeInstanceOf(Error)
    expect(Error.isError(error)).toBe(true)
    expect(error.name).toBe("NotFoundError")
    expect(error.message).toBe("Not found.")
    expect("data" in error).toBe(false)
  })

  test("takes a cause and a message that replaces the default one", () => {
    const cause = new Error("Disk failure.")
    const error = new NotFoundError({ message: "Linked project was deleted.", cause })
    expect(error.message).toBe("Linked project was deleted.")
    expect(error.cause).toBe(cause)
  })

  test("has no cause unless the options give one", () => {
    expect(Object.hasOwn(new NotFoundError(), "cause")).toBe(false)
    expect(Object.hasOwn(new NotFoundError({ message: "Gone." }), "cause")).toBe(false)
  })

  test("starts its stack with the name and the message", () => {
    expect(new NotFoundError().stack).toStartWith("NotFoundError: Not found.\n")
  })

  describe("with a field of the subclass", () => {
    class HttpNotFoundError extends defineError("HttpNotFoundError", "Not found.") {
      readonly status = 404
    }

    test("keeps the field", () => {
      expect(new HttpNotFoundError().status).toBe(404)
    })

    test("serializes to JSON with the field alone, without the name, the message, and the cause", () => {
      const error = new HttpNotFoundError({ cause: new Error("Disk failure.") })
      expect("toJSON" in error).toBe(false)
      expect(JSON.stringify(error)).toBe('{"status":404}')
    })
  })
})

describe("an error without a default message", () => {
  class OrderRejectedError extends defineError("OrderRejectedError") {}

  test("takes the message and a cause", () => {
    const cause = new Error("Store closed.")
    const error = new OrderRejectedError({ message: "The store is closed on Sundays.", cause })
    expect(error.name).toBe("OrderRejectedError")
    expect(error.message).toBe("The store is closed on Sundays.")
    expect(error.cause).toBe(cause)
    expect("data" in error).toBe(false)
  })
})

describe("an error with an empty default message", () => {
  class CancelledError extends defineError("CancelledError", "") {}

  test("has an empty message unless the options give one", () => {
    expect(new CancelledError().message).toBe("")
    expect(new CancelledError({ message: "Cancelled by the user." }).message).toBe(
      "Cancelled by the user.",
    )
  })

  test("starts its stack with the name alone", () => {
    expect(new CancelledError().stack).toStartWith("CancelledError\n")
  })
})

describe("an error with a message function", () => {
  class FileTooLargeError extends defineError(
    "FileTooLargeError",
    ({ size, limit }: { size: number; limit: number }) =>
      `File of ${size / 1024} KB exceeds the limit of ${limit / 1024} KB.`,
  ) {}

  test("builds the message from the data and keeps the data", () => {
    const error = new FileTooLargeError({ size: 3072, limit: 2048 })
    expect(error.name).toBe("FileTooLargeError")
    expect(error.message).toBe("File of 3 KB exceeds the limit of 2 KB.")
    expect(error.data).toEqual({ size: 3072, limit: 2048 })
  })

  test("takes a cause and a message that replaces the built one", () => {
    const cause = new Error("Upload failed.")
    const error = new FileTooLargeError(
      { size: 3072, limit: 2048 },
      { message: "Too large.", cause },
    )
    expect(error.message).toBe("Too large.")
    expect(error.cause).toBe(cause)
    expect(error.data).toEqual({ size: 3072, limit: 2048 })
  })

  test("serializes to JSON with the data alone", () => {
    const error = new FileTooLargeError(
      { size: 3072, limit: 2048 },
      { cause: new Error("Timeout.") },
    )
    expect(JSON.stringify(error)).toBe('{"data":{"size":3072,"limit":2048}}')
  })

  test("keeps a string as data", () => {
    class UserNotFoundError extends defineError(
      "UserNotFoundError",
      (id: string) => `User ${id} not found.`,
    ) {}
    const error = new UserNotFoundError("42")
    expect(error.message).toBe("User 42 not found.")
    expect(error.data).toBe("42")
  })

  test("keeps omitted data as undefined, which the default parameter does not replace", () => {
    class RetryError extends defineError(
      "RetryError",
      (attempt: number = 1) => `Attempt ${attempt} failed.`,
    ) {}
    const cause = new Error("Timeout.")
    const error = new RetryError(undefined, { cause })
    expect(error.message).toBe("Attempt 1 failed.")
    expect(error.data).toBeUndefined()
    expect(error.cause).toBe(cause)
  })
})
