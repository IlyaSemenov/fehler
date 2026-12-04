import { isError } from "fehler"

import { ForbiddenError, InvalidUrlError, RetryErrorBase, UserBlockedError } from "./errors.ts"
import { findNotFound, getActiveUser, parseUrl, toResponse } from "./users.ts"

const responses = [1, 2, 3].map(id => {
  const user = getActiveUser(id)
  return isError(user) ? toResponse(user) : user.email
})

const url = parseUrl("not a url")
const wrapped = new Error("Request failed.", { cause: getActiveUser(3) })

console.log(
  JSON.stringify({
    responses,
    invalidUrl: url instanceof InvalidUrlError && [url.message, url.cause instanceof TypeError],
    cause: findNotFound(wrapped)?.data,
    string: String(new UserBlockedError()),
    stack: new ForbiddenError().stack?.split("\n")[0],
    status: new ForbiddenError().status,
    retry: new RetryErrorBase().message,
  }),
)
