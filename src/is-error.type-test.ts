import { expectTypeOf, test } from "bun:test"

import { defineError } from "./define-error"
import { isError } from "./is-error"

class NotFoundError extends defineError("NotFoundError") {}

test("narrows a union of values and errors", () => {
  const result = {} as NotFoundError | { id: string }
  if (isError(result)) {
    expectTypeOf(result).toEqualTypeOf<NotFoundError>()
  } else {
    expectTypeOf(result).toEqualTypeOf<{ id: string }>()
  }
})
