// A second copy of `BatchError` from `../errors.ts`, defined with its own installation of the package.

import { brandErrorClass } from "fehler"

export class BatchError extends brandErrorClass(AggregateError, "my-queue.BatchError") {}
