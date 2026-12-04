import { expect, test } from "bun:test"

import { defineError } from "./define-error"
import { matchError } from "./match-error"

class NotFoundError extends defineError("NotFoundError", (id: string) => `${id} not found.`) {}
class ForbiddenError extends defineError("ForbiddenError", "Forbidden.") {}

test("calls the handler of the error name", () => {
  const match = (error: NotFoundError | ForbiddenError) =>
    matchError(error, {
      NotFoundError: e => `404 ${e.data}`,
      ForbiddenError: () => "403",
    })
  expect(match(new NotFoundError("42"))).toBe("404 42")
  expect(match(new ForbiddenError())).toBe("403")
})

/** Returns what the function throws, or undefined when it returns. */
function catchThrown(fn: () => unknown): unknown {
  try {
    fn()
  } catch (thrown) {
    return thrown
  }
  return undefined
}

test("throws an error that no handler matches", () => {
  const error = new ForbiddenError() as unknown as NotFoundError
  expect(catchThrown(() => matchError(error, { NotFoundError: () => 404 }))).toBe(error)
})

test("does not take inherited members for handlers", () => {
  class ToStringError extends defineError("toString", "") {}
  const error = new ToStringError() as unknown as NotFoundError
  expect(catchThrown(() => matchError(error, { NotFoundError: () => 404 }))).toBe(error)
})
