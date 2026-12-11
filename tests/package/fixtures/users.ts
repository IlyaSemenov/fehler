import {
  findCause,
  findCauseBy,
  ignoreErrorOfType,
  type InferError,
  type InferValue,
  matchError,
  throwIfError,
  trySync,
} from "fehler"

import { InvalidUrlError, UserBlockedError, UserNotFoundError } from "./errors.ts"

export interface User {
  id: number
  email: string
  blocked: boolean
}

const users: User[] = [
  { id: 1, email: "alice@example.com", blocked: false },
  { id: 2, email: "bob@example.com", blocked: true },
]

// The return types are inferred, so that the declarations must name the error classes.
export function getActiveUser(id: number) {
  const user = users.find(user => user.id === id)
  if (!user) {
    return new UserNotFoundError(id)
  }
  return user.blocked ? new UserBlockedError() : user
}

export type ActiveUser = InferValue<ReturnType<typeof getActiveUser>>
export type ActiveUserError = InferError<ReturnType<typeof getActiveUser>>

export function toResponse(error: ActiveUserError) {
  return matchError(error, {
    UserNotFoundError: e => ({ status: 404 as const, id: e.data }),
    UserBlockedError: () => ({ status: 403 as const }),
  })
}

export function loadActiveUser(id: number) {
  return Promise.resolve(getActiveUser(id)).then(throwIfError)
}

export const ignoreBlocked = ignoreErrorOfType(UserBlockedError)

export function parseUrl(input: string) {
  return trySync(
    () => new URL(input),
    cause => new InvalidUrlError(input, { cause }),
  )
}

export function findNotFound(error: unknown) {
  return findCause(error, UserNotFoundError)
}

export function findAbort(error: unknown) {
  return findCauseBy(error, e => e.name === "AbortError")
}

export function findDomException(error: unknown) {
  return findCauseBy(error, (e): e is DOMException => e instanceof DOMException)
}
