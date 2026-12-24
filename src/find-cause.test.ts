import { describe, expect, test } from "bun:test"
import { runInNewContext } from "node:vm"

import { brandErrorClass } from "./brand-error-class"
import { defineError } from "./define-error"
import { findCause, findCauseBy } from "./find-cause"

describe("findCause", () => {
  class EmailTakenError extends defineError("EmailTakenError", "Email is taken.") {}

  test("returns an error of a subclass in the cause chain", () => {
    class SocialEmailTakenError extends EmailTakenError {}
    const emailTaken = new SocialEmailTakenError()
    const error = new Error("Signup failed.", { cause: emailTaken })
    expect(findCause(error, EmailTakenError)).toBe(emailTaken)
  })

  test("returns an error of another copy of a branded class", () => {
    class RetryError extends brandErrorClass(Error, "find-cause.RetryError") {}
    class RetryErrorCopy extends brandErrorClass(Error, "find-cause.RetryError") {}
    const retry = new RetryErrorCopy("Too many requests.")
    expect(findCause(new Error("Job failed.", { cause: retry }), RetryError)).toBe(retry)
  })

  test("accepts the native Error class", () => {
    const error = new Error("Failed.")
    expect(findCause(error, Error)).toBe(error)
  })

  test("skips an error of another class with the same name", () => {
    class OtherEmailTakenError extends defineError("EmailTakenError", "Email is taken.") {}
    expect(findCause(new OtherEmailTakenError(), EmailTakenError)).toBeUndefined()
  })
})

describe("findCauseBy", () => {
  test("returns the value itself when it matches", () => {
    const error = new Error("Root.")
    expect(findCauseBy(error, e => e.message === "Root.")).toBe(error)
  })

  test("returns the first matching error in the cause chain", () => {
    const inner = new Error("Inner.", { cause: new Error("Innermost.") })
    const error = new Error("Outer.", { cause: inner })
    expect(findCauseBy(error, e => e.message.startsWith("Inner"))).toBe(inner)
  })

  test("returns undefined when no error matches", () => {
    expect(
      findCauseBy(new Error("Outer.", { cause: new Error("Inner.") }), () => false),
    ).toBeUndefined()
  })

  test("stops at a cause that is not an error", () => {
    const error = new Error("Outer.", {
      cause: { name: "AbortError", cause: new Error("Hidden.") },
    })
    expect(findCauseBy(error, e => e.message === "Hidden.")).toBeUndefined()
    expect(findCauseBy("Not an error.", () => true)).toBeUndefined()
  })

  test("follows only cause, not the errors of an AggregateError", () => {
    const error = new AggregateError([new Error("Member.")], "Aggregate.")
    expect(findCauseBy(error, e => e.message === "Member.")).toBeUndefined()
  })

  test("calls the predicate once for each error and stops at a cycle", () => {
    const error1 = new Error("One.")
    const error2 = new Error("Two.", { cause: error1 })
    error1.cause = error2
    const checked: Error[] = []
    const predicate = (e: Error) => {
      checked.push(e)
      if (checked.length > 2) {
        throw new Error("The cycle was not detected.")
      }
      return false
    }
    expect(findCauseBy(error1, predicate)).toBeUndefined()
    expect(checked).toEqual([error1, error2])
  })

  test("lets an exception of the predicate propagate", () => {
    expect(() =>
      findCauseBy(new Error("Outer."), () => {
        throw new Error("Predicate failed.")
      }),
    ).toThrow("Predicate failed.")
  })

  test("finds an error of another realm", () => {
    const error: unknown = runInNewContext("new Error('Outer.', { cause: new Error('Inner.') })")
    expect(findCauseBy(error, e => e.message === "Inner.")?.message).toBe("Inner.")
  })

  test("tells an abort from a timeout by name", () => {
    const isAbort = (e: Error) => e.name === "AbortError"
    const abort = AbortSignal.abort().reason as DOMException
    const timeout = new DOMException("Timed out.", "TimeoutError")
    expect(findCauseBy(new Error("Request failed.", { cause: abort }), isAbort)).toBe(abort)
    expect(findCauseBy(new Error("Request failed.", { cause: timeout }), isAbort)).toBeUndefined()
  })
})
