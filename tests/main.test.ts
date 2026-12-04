import { describe, expect, test } from "bun:test"

import { defineError, findCause, isError, matchError } from "fehler"

class UserNotFoundError extends defineError(
  "UserNotFoundError",
  (id: string) => `User ${id} not found.`,
) {}
class UserBlockedError extends defineError("UserBlockedError", "User is blocked.") {}

interface User {
  id: string
  blocked: boolean
}

const users: Record<string, User> = {
  active: { id: "active", blocked: false },
  blocked: { id: "blocked", blocked: true },
}

function getActiveUser(id: string): User | UserNotFoundError | UserBlockedError {
  if (id === "offline") {
    throw new Error("Database is unreachable.")
  }
  const user = users[id]
  if (!user) {
    return new UserNotFoundError(id)
  }
  return user.blocked ? new UserBlockedError() : user
}

function getStatus(id: string): number {
  const user = getActiveUser(id)
  if (!isError(user)) {
    return 200
  }
  return matchError(user, {
    UserNotFoundError: () => 404,
    UserBlockedError: () => 403,
  })
}

describe("expected and unexpected errors", () => {
  test("returns expected errors as values for the caller to handle", () => {
    expect(getStatus("active")).toBe(200)
    expect(getStatus("missing")).toBe(404)
    expect(getStatus("blocked")).toBe(403)
  })

  test("leaves unexpected errors thrown", () => {
    expect(() => getStatus("offline")).toThrow("Database is unreachable.")
  })
})

test("finds an expected error wrapped as a cause", () => {
  const error = new Error("Unexpected missing user.", { cause: getActiveUser("missing") })
  expect(findCause(error, UserNotFoundError)?.data).toBe("missing")
})
