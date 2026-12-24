import { describe, expectTypeOf, test } from "bun:test"

import { defineError } from "./define-error"
import { type ErrorHandlers, matchError } from "./match-error"

class NotFoundError extends defineError("NotFoundError", (id: string) => `${id} not found.`) {}
class ForbiddenError extends defineError("ForbiddenError", "Forbidden.") {}

declare const named: NotFoundError | ForbiddenError
declare const mixed: NotFoundError | TypeError
declare const httpStatusName: `Http${number}Error`
declare const eitherName: "BadRequestError" | "ConflictError"
declare const literalOrTemplateName: "UnknownError" | `Http${number}Error`

describe("matchError", () => {
  test("passes each handler its error and returns the union of the results", () => {
    const result = matchError(named, {
      NotFoundError: e => {
        expectTypeOf(e).toEqualTypeOf<NotFoundError>()
        return 404 as const
      },
      ForbiddenError: e => {
        expectTypeOf(e).toEqualTypeOf<ForbiddenError>()
        return "403" as const
      },
    })
    expectTypeOf(result).toEqualTypeOf<404 | "403">()
  })

  test("passes an error whose name is a union of literals to the handler of each name", () => {
    class RequestError extends defineError(eitherName, "Bad request.") {
      readonly status = 400
    }
    const result = matchError(new RequestError(), {
      BadRequestError: e => {
        expectTypeOf(e).toEqualTypeOf<RequestError>()
        return e.status
      },
      ConflictError: e => e.status,
    })
    expectTypeOf(result).toEqualTypeOf<number>()
  })

  test("requires a handler for every error name", () => {
    // @ts-expect-error ForbiddenError has no handler.
    matchError(named, { NotFoundError: () => 404 })
  })

  test("rejects handlers of other names", () => {
    matchError(named, {
      NotFoundError: () => 404,
      ForbiddenError: () => 403,
      // @ts-expect-error The union has no such error.
      ConflictError: () => 409,
    })
  })

  test("lists the allowed names when a handler has another name", () => {
    type Handlers = ErrorHandlers<typeof named, { ConflictError: number }>
    expectTypeOf<Handlers["ConflictError"]>().toEqualTypeOf<{
      "Use the name of an error of the union": "NotFoundError" | "ForbiddenError"
    }>()
  })

  test("rejects errors without a literal name", () => {
    // @ts-expect-error TypeError has no literal name.
    matchError(mixed, { NotFoundError: () => 404 })
  })

  test("rejects errors whose name is a template of infinitely many names", () => {
    class HttpError extends defineError(httpStatusName, "Request failed.") {}
    // @ts-expect-error HttpError has no literal name.
    matchError(new HttpError(), {})
  })

  test("rejects errors whose name joins a literal and a template of infinitely many names", () => {
    class HttpError extends defineError(literalOrTemplateName, "Request failed.") {}
    // @ts-expect-error HttpError has no literal name.
    matchError(new HttpError(), { UnknownError: () => 500 })
  })
})
