import { describe, expectTypeOf, test } from "bun:test"

import { defineBrandedError } from "./define-branded-error"
import type { DataErrorClass, NamedErrorClass, RequiredMessageErrorClass } from "./define-error"

describe("defineBrandedError", () => {
  test("returns the same types of classes as defineError", () => {
    expectTypeOf(defineBrandedError("my-queue", "ClosedError", "Closed.")).toEqualTypeOf<
      NamedErrorClass<"ClosedError">
    >()
    expectTypeOf(
      defineBrandedError("my-queue", "ClosedError", { message: () => "Closed." }),
    ).toEqualTypeOf<NamedErrorClass<"ClosedError">>()
    expectTypeOf(defineBrandedError("my-queue", "RejectedError")).toEqualTypeOf<
      RequiredMessageErrorClass<"RejectedError">
    >()
    expectTypeOf(
      defineBrandedError("my-queue", "NotFoundError", (id: number) => `Job ${id} not found.`),
    ).toEqualTypeOf<DataErrorClass<"NotFoundError", [id: number]>>()
  })

  test("rejects the message functions that defineError rejects", () => {
    // @ts-expect-error A function without parameters would take the options for the data.
    defineBrandedError("my-queue", "FailedError", () => "Failed.")
    // @ts-expect-error No data would satisfy the parameter.
    defineBrandedError("my-queue", "FailedError", reason => String(reason))
  })

  test("requires the names of both the package and the error", () => {
    // @ts-expect-error The name of the error is missing.
    defineBrandedError("my-queue")
  })
})
