import { describe, expectTypeOf, test } from "bun:test"

import { defineError } from "./define-error"
import { findCause, findCauseBy } from "./find-cause"

describe("findCause", () => {
  test("returns the instance type of the class", () => {
    class EmailTakenError extends defineError(
      "EmailTakenError",
      (email: string) => `${email} is taken.`,
    ) {}
    expectTypeOf(findCause(new Error(), EmailTakenError)).toEqualTypeOf<
      EmailTakenError | undefined
    >()
  })

  test("accepts an abstract class", () => {
    abstract class AppError extends Error {}
    expectTypeOf(findCause(new Error(), AppError)).toEqualTypeOf<AppError | undefined>()
  })
})

describe("findCauseBy", () => {
  test("narrows the result to the type of a type guard", () => {
    const isDomException = (e: Error): e is DOMException => e instanceof DOMException
    expectTypeOf(findCauseBy(new Error(), isDomException)).toEqualTypeOf<DOMException | undefined>()
  })

  test("returns an error for a boolean predicate", () => {
    expectTypeOf(findCauseBy(new Error(), e => e.name === "AbortError")).toEqualTypeOf<
      Error | undefined
    >()
  })

  test("rejects a predicate of a narrower parameter", () => {
    // @ts-expect-error The predicate gets every error of the chain.
    findCauseBy(new Error(), (e: DOMException) => e.code === 20)
  })
})
