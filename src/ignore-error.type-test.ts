import { describe, expectTypeOf, test } from "bun:test"

import { defineError } from "./define-error"
import { ignoreError, ignoreErrorOfType } from "./ignore-error"
import { throwIfError } from "./throw-if-error"

class UserNotFoundError extends defineError(
  "UserNotFoundError",
  (id: number) => `User ${id} not found.`,
) {}
class UserBlockedError extends defineError("UserBlockedError", "User is blocked.") {}
class OrderRejectedError extends defineError("OrderRejectedError") {}

interface User {
  id: number
}

type Result = User | null | UserNotFoundError | UserBlockedError

const result = {} as Result
const promise = {} as Promise<Result>
const emptyPromise = {} as Promise<void | UserBlockedError>

describe("ignoreError", () => {
  test("replaces every error with undefined", () => {
    expectTypeOf(ignoreError(result)).toEqualTypeOf<User | null | undefined>()
    expectTypeOf(promise.then(ignoreError)).toEqualTypeOf<Promise<User | null | undefined>>()
    expectTypeOf(emptyPromise.then(ignoreError)).toEqualTypeOf<Promise<void | undefined>>()
  })

  test("accepts a result that may be any error", () => {
    expectTypeOf(ignoreError({} as any)).toEqualTypeOf<any>()
    expectTypeOf(ignoreError({} as unknown)).toEqualTypeOf<unknown>()
  })

  test("rejects a result without errors", () => {
    // @ts-expect-error The result has no errors.
    ignoreError({} as User)
  })

  test("rejects a class of errors", () => {
    // @ts-expect-error Only ignoreErrorOfType takes classes.
    ignoreError(UserBlockedError)
  })

  test("rejects a promise or a union containing one", () => {
    // @ts-expect-error Use the .then of the promise.
    ignoreError(promise)
    // @ts-expect-error A promise in a union is not accepted either.
    ignoreError({} as Result | Promise<Result>)
  })
})

describe("ignoreErrorOfType", () => {
  test("replaces the error of the class with undefined", () => {
    expectTypeOf(ignoreErrorOfType(UserBlockedError)(result)).toEqualTypeOf<
      User | null | UserNotFoundError | undefined
    >()
  })

  test("replaces an error with data with undefined", () => {
    expectTypeOf(ignoreErrorOfType(UserNotFoundError)(result)).toEqualTypeOf<
      User | null | UserBlockedError | undefined
    >()
  })

  test("replaces the errors of several classes with undefined", () => {
    expectTypeOf(ignoreErrorOfType(UserNotFoundError, UserBlockedError)(result)).toEqualTypeOf<
      User | null | undefined
    >()
  })

  test("infers the result in a promise chain", () => {
    expectTypeOf(promise.then(ignoreErrorOfType(UserNotFoundError))).toEqualTypeOf<
      Promise<User | null | UserBlockedError | undefined>
    >()
    expectTypeOf(emptyPromise.then(ignoreErrorOfType(UserBlockedError))).toEqualTypeOf<
      Promise<void | undefined>
    >()
    expectTypeOf(
      promise.then(ignoreErrorOfType(UserNotFoundError)).then(throwIfError),
    ).toEqualTypeOf<Promise<User | null | undefined>>()
  })

  test("accepts a result that may be any error", () => {
    const ignore = ignoreErrorOfType(UserBlockedError)
    expectTypeOf(ignore({} as any)).toEqualTypeOf<any>()
    expectTypeOf(ignore({} as unknown)).toEqualTypeOf<unknown>()
    expectTypeOf(ignore({} as User | Error)).toEqualTypeOf<User | Error | undefined>()
  })

  test("rejects a result that cannot contain the error", () => {
    // @ts-expect-error The result has no OrderRejectedError.
    ignoreErrorOfType(OrderRejectedError)(result)
    // @ts-expect-error The result has only one of the errors.
    ignoreErrorOfType(UserNotFoundError, OrderRejectedError)(result)
    // @ts-expect-error The result of the promise has no OrderRejectedError.
    void promise.then(ignoreErrorOfType(OrderRejectedError))
  })

  test("rejects a promise or a union containing one", () => {
    // @ts-expect-error Use the .then of the promise.
    ignoreErrorOfType(UserBlockedError)(promise)
    // @ts-expect-error A promise in a union is not accepted either.
    ignoreErrorOfType(UserBlockedError)({} as Result | Promise<Result>)
  })

  test("is called before it is passed to the .then of a promise", () => {
    // @ts-expect-error The result is not a class.
    void promise.then(ignoreErrorOfType)
    // @ts-expect-error The result is not a class.
    void emptyPromise.then(ignoreErrorOfType)
  })

  test("requires a class", () => {
    // @ts-expect-error Use ignoreError to ignore every error.
    ignoreErrorOfType()
  })

  test("accepts a tuple of classes, but not an array, which may be empty", () => {
    const tuple = [UserNotFoundError, UserBlockedError] as const
    expectTypeOf(ignoreErrorOfType(...tuple)(result)).toEqualTypeOf<User | null | undefined>()
    const array = [UserNotFoundError, UserBlockedError]
    // @ts-expect-error The array may be empty.
    ignoreErrorOfType(...array)
  })

  test("accepts an abstract class", () => {
    abstract class OrderError extends defineError("OrderError") {}
    expectTypeOf(ignoreErrorOfType(OrderError)({} as User | OrderError)).toEqualTypeOf<
      User | undefined
    >()
  })

  test("rejects a class of errors without a literal name", () => {
    // @ts-expect-error Error has no literal name.
    ignoreErrorOfType(Error)
    // @ts-expect-error TypeError has no literal name.
    ignoreErrorOfType(UserBlockedError, TypeError)
  })

  test("rejects a class of values other than errors", () => {
    // @ts-expect-error A date is not an error.
    ignoreErrorOfType(Date)
  })
})
