import { describe, expect, test } from "bun:test"
import { runInNewContext } from "node:vm"

import { brandErrorClass } from "./brand-error-class"
import { defineError } from "./define-error"
import { ignoreError, ignoreErrorOfType } from "./ignore-error"
import { throwIfError } from "./throw-if-error"

class UserNotFoundError extends defineError(
  "UserNotFoundError",
  (id: number) => `User ${id} not found.`,
) {}
class UserBlockedError extends defineError("UserBlockedError", "User is blocked.") {}

type Result = { id: number } | null | UserNotFoundError | UserBlockedError

const user = { id: 1 }
const notFound = new UserNotFoundError(1)
const blocked = new UserBlockedError()

function getUser(result: Result): Promise<Result> {
  return Promise.resolve(result)
}

describe("ignoreError", () => {
  test("replaces an error with undefined", () => {
    expect(ignoreError(notFound as Result)).toBeUndefined()
  })

  test("replaces an error of another realm with undefined", () => {
    expect(ignoreError(runInNewContext("new Error()") as unknown)).toBeUndefined()
  })

  test("returns a value", () => {
    expect(ignoreError(user as Result)).toBe(user)
    expect(ignoreError(null as Result)).toBe(null)
  })

  test("resolves a promise chain to undefined for an error", async () => {
    expect(await getUser(notFound).then(ignoreError)).toBeUndefined()
  })
})

describe("ignoreErrorOfType", () => {
  test("replaces an error of the class with undefined", () => {
    expect(ignoreErrorOfType(UserNotFoundError)(notFound as Result)).toBeUndefined()
  })

  test("replaces an error of a subclass with undefined", () => {
    class DeletedUserError extends UserNotFoundError {}
    expect(ignoreErrorOfType(UserNotFoundError)(new DeletedUserError(1) as Result)).toBeUndefined()
  })

  test("replaces an error of another copy of a branded class with undefined", () => {
    const createClass = () =>
      class extends brandErrorClass(defineError("RetryError", "Retry."), "ignore.RetryError") {}
    const RetryError = createClass()
    const RetryErrorCopy = createClass()
    expect(ignoreErrorOfType(RetryError)(new RetryErrorCopy())).toBeUndefined()
  })

  test("replaces an error of any of several classes with undefined", () => {
    const ignore = ignoreErrorOfType(UserNotFoundError, UserBlockedError)
    expect(ignore(notFound as Result)).toBeUndefined()
    expect(ignore(blocked as Result)).toBeUndefined()
  })

  test("returns an error of another class", () => {
    expect(ignoreErrorOfType(UserNotFoundError)(blocked as Result)).toBe(blocked)
  })

  test("returns an error of another class with the same name", () => {
    class OtherUserBlockedError extends defineError("UserBlockedError", "User is blocked.") {}
    const error = new OtherUserBlockedError()
    expect<unknown>(ignoreErrorOfType(UserBlockedError)(error as Result)).toBe(error)
  })

  test("returns a value", () => {
    const ignore = ignoreErrorOfType(UserNotFoundError)
    expect(ignore(user as Result)).toBe(user)
    expect(ignore(null as Result)).toBe(null)
  })

  test("resolves a promise chain to undefined for an error of the class", async () => {
    expect(await getUser(notFound).then(ignoreErrorOfType(UserNotFoundError))).toBeUndefined()
  })

  test("leaves another error of a promise chain to throwIfError", async () => {
    const promise = getUser(blocked).then(ignoreErrorOfType(UserNotFoundError)).then(throwIfError)
    await expect(promise).rejects.toBe(blocked)
  })
})
