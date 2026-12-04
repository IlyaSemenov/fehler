import { expectTypeOf, test } from "bun:test"

import { defineError } from "./define-error"
import { findCause } from "./find-cause"

class EmailTakenError extends defineError(
  "EmailTakenError",
  (email: string) => `${email} is taken.`,
) {}

test("returns the instance type of the class", () => {
  expectTypeOf(findCause(new Error(), EmailTakenError)).toEqualTypeOf<EmailTakenError | undefined>()
})

test("accepts an abstract class", () => {
  abstract class AppError extends Error {}
  expectTypeOf(findCause(new Error(), AppError)).toEqualTypeOf<AppError | undefined>()
})
