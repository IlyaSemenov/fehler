import { expect, test } from "bun:test"

import { defineError } from "./define-error"
import { findCause } from "./find-cause"

class EmailTakenError extends defineError(
  "EmailTakenError",
  (email: string) => `${email} is taken.`,
) {}
class SignupError extends defineError("SignupError", "Signup failed.") {}

test("returns the value itself when it has the class", () => {
  const error = new EmailTakenError("a@example.com")
  expect(findCause(error, EmailTakenError)).toBe(error)
})

test("returns the first error of the class in the cause chain", () => {
  const emailTaken = new EmailTakenError("a@example.com")
  const error = new SignupError({ cause: new Error("Wrapped.", { cause: emailTaken }) })
  expect(findCause(error, EmailTakenError)).toBe(emailTaken)
})

test("returns undefined when no error has the class", () => {
  expect(findCause(new SignupError({ cause: "Not an error." }), EmailTakenError)).toBeUndefined()
  expect(findCause("Not an error.", Error)).toBeUndefined()
})

test("stops at a cycle", () => {
  const error1 = new Error("One.")
  const error2 = new Error("Two.", { cause: error1 })
  error1.cause = error2
  expect(findCause(error1, EmailTakenError)).toBeUndefined()
})
