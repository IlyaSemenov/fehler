import { expect, test } from "bun:test"

import { defineError } from "./define-error"
import { throwIfError } from "./throw-if-error"

class UserNotFoundError extends defineError("UserNotFoundError", "User not found.") {}

test("returns a value", () => {
  const user = { id: 1 }
  expect(throwIfError(user)).toBe(user)
  expect(throwIfError(null)).toBe(null)
  expect(throwIfError(undefined)).toBe(undefined)
})

test("throws the error itself", () => {
  const error = new UserNotFoundError()
  let thrown: unknown
  try {
    throwIfError(error)
  } catch (caught) {
    thrown = caught
  }
  expect(thrown).toBe(error)
})

test("rejects a promise chain with the error itself", async () => {
  const error = new UserNotFoundError()
  await expect(Promise.resolve(error).then(throwIfError)).rejects.toBe(error)
})
