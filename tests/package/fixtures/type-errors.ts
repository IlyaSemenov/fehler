// Type errors that the package reports to a consumer; each directive stands above the line where every version of TypeScript reports its error.

import { defineError, ignoreErrorOfType, matchError, trySync } from "fehler"

import { UserBlockedError } from "./errors.ts"

declare const httpStatusName: `Http${number}Error`

export class HttpError extends defineError(httpStatusName) {}

// @ts-expect-error The message function must take exactly one parameter.
defineError("RangeError", (min: number, max: number) => `${min}..${max}`)

// @ts-expect-error The parameter of the message function needs a type.
defineError("ParseError", input => `${input}`)

const httpError = new HttpError({ message: "Request failed." })
// @ts-expect-error HttpError has no literal name.
matchError(httpError, {})

// @ts-expect-error TypeError has no literal name.
ignoreErrorOfType(TypeError)

// @ts-expect-error A result is not a class.
void Promise.resolve(new UserBlockedError()).then(ignoreErrorOfType)

trySync(
  () => 1,
  // @ts-expect-error A native error has no literal name.
  cause => new Error("Failed.", { cause }),
)

trySync(
  // @ts-expect-error trySync catches only synchronous exceptions.
  async () => 1,
  cause => new UserBlockedError({ cause }),
)
