import { expect, test } from "bun:test"
import { runInNewContext } from "node:vm"

import { isError } from "./is-error"

test("recognizes errors", () => {
  expect(isError(new Error())).toBe(true)
  expect(isError(new TypeError())).toBe(true)
  expect(isError({ name: "Error", message: "Fake." })).toBe(false)
  expect(isError("Error")).toBe(false)
  expect(isError(undefined)).toBe(false)
})

test("recognizes a DOMException", () => {
  expect(isError(new DOMException("Aborted.", "AbortError"))).toBe(true)
})

test("recognizes an error of another realm with Error.isError", () => {
  expect(isError(runInNewContext("new Error()"))).toBe(true)
})

test("falls back to instanceof without Error.isError", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Error, "isError")!
  try {
    Reflect.deleteProperty(Error, "isError")
    expect(isError(new Error())).toBe(true)
    expect(isError(runInNewContext("new Error()"))).toBe(false)
  } finally {
    Object.defineProperty(Error, "isError", descriptor)
  }
})
