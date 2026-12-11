import { expectTypeOf, test } from "bun:test"

import { defineError } from "./define-error"
import { throwIfError } from "./throw-if-error"

class UserNotFoundError extends defineError("UserNotFoundError", "User not found.") {}
class UserBlockedError extends defineError("UserBlockedError", "User is blocked.") {}

interface User {
  id: number
}

type Result = User | null | UserNotFoundError | UserBlockedError

test("returns the value of a result", () => {
  expectTypeOf(throwIfError({} as Result)).toEqualTypeOf<User | null>()
  expectTypeOf(throwIfError(undefined as void | UserNotFoundError)).toEqualTypeOf<void>()
  expectTypeOf(throwIfError({} as any)).toEqualTypeOf<any>()
})

test("returns the value of a result in a promise chain", () => {
  expectTypeOf(Promise.resolve({} as Result).then(throwIfError)).toEqualTypeOf<
    Promise<User | null>
  >()
})

test("never returns an error", () => {
  expectTypeOf(() => throwIfError(new UserNotFoundError())).toEqualTypeOf<() => never>()
})

test("does not accept a promise or a union containing one", () => {
  // @ts-expect-error Use the .then of the promise.
  void throwIfError(Promise.resolve({} as Result))
  // @ts-expect-error A promise in a union is not accepted either.
  void throwIfError({} as Result | Promise<Result>)
})
