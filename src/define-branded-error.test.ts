import { expect, test } from "bun:test"

import { brandErrorClass } from "./brand-error-class"
import { defineBrandedError } from "./define-branded-error"
import { defineError } from "./define-error"

class JobNotFoundError extends defineBrandedError(
  "my-queue",
  "JobNotFoundError",
  (id: number) => `Job ${id} not found.`,
) {}

test("defines an error with a message function as defineError does", () => {
  const cause = new Error("Disk failure.")
  const error = new JobNotFoundError(42, { cause })
  expect(error.name).toBe("JobNotFoundError")
  expect(error.message).toBe("Job 42 not found.")
  expect(error.data).toBe(42)
  expect(error.cause).toBe(cause)
})

test("defines an error without data as defineError does", () => {
  class QueueClosedError extends defineBrandedError("my-queue", "QueueClosedError", "Closed.") {}
  expect(new QueueClosedError().message).toBe("Closed.")
  class QueuePausedError extends defineBrandedError("my-queue", "QueuePausedError", {
    message: () => "Paused.",
  }) {}
  const cause = new Error("Maintenance.")
  expect(new QueuePausedError({ cause }).message).toBe("Paused.")
  expect(new QueuePausedError({ cause }).cause).toBe(cause)
  class JobRejectedError extends defineBrandedError("my-queue", "JobRejectedError") {}
  expect(new JobRejectedError("Too large.").message).toBe("Too large.")
})

test("brands the class with the names of the package and of the error", () => {
  class JobNotFoundErrorCopy extends brandErrorClass(
    defineError("JobNotFoundError", "Not found."),
    "my-queue.JobNotFoundError",
  ) {}
  expect(new JobNotFoundErrorCopy() instanceof JobNotFoundError).toBe(true)
  expect(new JobNotFoundError(42) instanceof JobNotFoundErrorCopy).toBe(true)
})

test("does not recognize an error of the same name of another package", () => {
  class OtherJobNotFoundError extends defineBrandedError(
    "other-queue",
    "JobNotFoundError",
    "Not found.",
  ) {}
  expect(new OtherJobNotFoundError() instanceof JobNotFoundError).toBe(false)
})
