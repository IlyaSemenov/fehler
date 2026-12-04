import { defineError } from "fehler"

export class UserBlockedError extends defineError("UserBlockedError", "User is blocked.") {}

export class UserNotFoundError extends defineError(
  "UserNotFoundError",
  (id: number) => `User ${id} not found.`,
) {}

export class OrderRejectedError extends defineError("OrderRejectedError") {}

export class ForbiddenError extends defineError("ForbiddenError", "Access denied.") {
  readonly status = 403
}

export class InvalidUrlError extends defineError(
  "InvalidUrlError",
  (url: string) => `Invalid URL ${url}.`,
) {}

/** Base class assigned to a constant, whose declaration names the class type of the package. */
export const RetryErrorBase = defineError(
  "RetryError",
  (attempt: number = 1) => `Attempt ${attempt} failed.`,
)
