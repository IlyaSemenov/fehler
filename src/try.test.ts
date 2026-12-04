import { expect, test } from "bun:test"

import { defineError } from "./define-error"
import { trySync } from "./try"

class InvalidUrlError extends defineError(
  "InvalidUrlError",
  (url: string) => `Invalid URL ${url}.`,
) {}

test("returns the result", () => {
  const url = trySync(
    () => new URL("https://example.com"),
    cause => new InvalidUrlError("https://example.com", { cause }),
  )
  expect(url).toBeInstanceOf(URL)
})

test("returns the error produced by onThrow", () => {
  const error = trySync(
    () => new URL("example"),
    cause => new InvalidUrlError("example", { cause }),
  )
  expect(error).toBeInstanceOf(InvalidUrlError)
  expect((error as InvalidUrlError).cause).toBeInstanceOf(TypeError)
})

test("propagates what onThrow rethrows", () => {
  const failure = new Error("Out of memory.")
  let thrown: unknown
  try {
    trySync(
      () => {
        throw failure
      },
      cause => {
        throw cause
      },
    )
  } catch (error) {
    thrown = error
  }
  expect(thrown).toBe(failure)
})
