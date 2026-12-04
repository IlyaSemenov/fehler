// TypeScript code, which only Oxlint parses, where a local type does not shadow the imported function.

import { defineError } from "fehler"

export function createError() {
  type defineError = string
  const name: defineError = "Blocked"
  return new (class UserBlockedError extends defineError("BlockedError") {})({ message: name })
}
