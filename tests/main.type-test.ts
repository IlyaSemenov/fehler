import { expectTypeOf, test } from "bun:test"

import { defineError, type InferError, type InferValue } from "fehler"

class UserNotFoundError extends defineError(
  "UserNotFoundError",
  (id: number) => `User ${id} not found.`,
) {}
class UserBlockedError extends defineError("UserBlockedError", "User is blocked.") {}

interface User {
  id: number
}

type Result = User | UserNotFoundError | UserBlockedError

test("infers values and errors of a result", () => {
  expectTypeOf<InferValue<Result>>().toEqualTypeOf<User>()
  expectTypeOf<InferError<Result>>().toEqualTypeOf<UserNotFoundError | UserBlockedError>()
})
