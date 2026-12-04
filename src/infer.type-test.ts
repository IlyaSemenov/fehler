import { expectTypeOf, test } from "bun:test"

import { defineError } from "./define-error"
import type { InferError, InferValue } from "./infer"

class UserNotFoundError extends defineError("UserNotFoundError", "User not found.") {}
class UserBlockedError extends defineError("UserBlockedError", "User is blocked.") {}

type Result = { id: number } | UserNotFoundError | UserBlockedError

test("InferValue keeps the values", () => {
  expectTypeOf<InferValue<Result>>().toEqualTypeOf<{ id: number }>()
})

test("InferError keeps the errors", () => {
  expectTypeOf<InferError<Result>>().toEqualTypeOf<UserNotFoundError | UserBlockedError>()
})
