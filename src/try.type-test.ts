import { expectTypeOf, test } from "bun:test"

import { defineError } from "./define-error"
import { trySync } from "./try"

class InvalidUrlError extends defineError(
  "InvalidUrlError",
  (url: string) => `Invalid URL ${url}.`,
) {}

test("returns the result or the error of onThrow", () => {
  expectTypeOf(
    trySync(
      () => new URL("example"),
      cause => new InvalidUrlError("example", { cause }),
    ),
  ).toEqualTypeOf<URL | InvalidUrlError>()
})

test("returns the result when onThrow only rethrows", () => {
  expectTypeOf(
    trySync(
      () => 1,
      cause => {
        throw cause
      },
    ),
  ).toEqualTypeOf<number>()
})

test("accepts a function that returns any", () => {
  expectTypeOf(
    trySync(
      () => JSON.parse("{}"),
      cause => new InvalidUrlError("example", { cause }),
    ),
  ).toEqualTypeOf<any>()
})

test("rejects a function that returns a promise, whose rejection onThrow would not catch", () => {
  trySync(
    // @ts-expect-error Use the .catch of the promise.
    async () => new URL("example"),
    cause => new InvalidUrlError("example", { cause }),
  )
  trySync(
    // @ts-expect-error A promise in a union is rejected as well.
    () => (Math.random() > 0.5 ? Promise.resolve(1) : 1),
    cause => new InvalidUrlError("example", { cause }),
  )
})

test("requires onThrow to return an error with a literal name", () => {
  // @ts-expect-error Only the caller knows which exceptions are expected.
  trySync(() => 1)
  trySync(
    () => 1,
    // @ts-expect-error A fallback value is not an error.
    () => null,
  )
  trySync(
    () => 1,
    // @ts-expect-error A native error has no literal name.
    cause => new Error("Failed.", { cause }),
  )
})
