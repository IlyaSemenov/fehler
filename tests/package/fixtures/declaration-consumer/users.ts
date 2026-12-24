// Uses the modules of the consumer through their emitted declarations; each checked call stays on one line, where every version of TypeScript reports its error.

import { type DataErrorClass, matchError } from "fehler"

import {
  BatchError,
  ForbiddenError,
  JobNotFoundError,
  OrderRejectedError,
  RetryErrorBase,
  UserBlockedError,
  UserNotFoundError,
} from "../declarations/errors.js"
import {
  type ActiveUser,
  type ActiveUserError,
  findAbort,
  findDomException,
  getActiveUser,
  ignoreBlocked,
  loadActiveUser,
  toResponse,
  type User,
} from "../declarations/users.js"

const user = getActiveUser(1)
if (!(user instanceof Error)) {
  const email: string = user.email
  void email
}

const value: User = {} as ActiveUser
const errors: UserNotFoundError | UserBlockedError = {} as ActiveUserError
void [value, errors]

const loaded: Promise<User> = loadActiveUser(1)
void loaded

const unblocked: User | UserNotFoundError | undefined = ignoreBlocked(getActiveUser(1))
void unblocked

const abort: Error | undefined = findAbort(new Error())
const domException: DOMException | undefined = findDomException(new Error())
void [abort, domException]

const response: { status: 404; id: number } | { status: 403 } = toResponse(new UserNotFoundError(1))
void response

const status: 403 = new ForbiddenError().status
const id: number = new UserNotFoundError(1).data
const base: DataErrorClass<"RetryError", [attempt?: number]> = RetryErrorBase
const blocked: UserBlockedError = new UserBlockedError(undefined, { cause: new Error() })
const rejected: OrderRejectedError = new OrderRejectedError("Rejected.", { cause: new Error() })
const rejectedByOptions: OrderRejectedError = new OrderRejectedError({ message: "Rejected." })
void [status, id, base, blocked, rejected, rejectedByOptions]

const batch: AggregateError = new BatchError([new Error()], "Batch failed.")
const jobId: number = new JobNotFoundError(1).data
void [batch, jobId]

const errorClasses: (abstract new (...args: never[]) => Error)[] = [
  UserBlockedError,
  OrderRejectedError,
  UserNotFoundError,
  RetryErrorBase,
]
void errorClasses

class ForwardingError extends OrderRejectedError {
  constructor(...args: ConstructorParameters<typeof OrderRejectedError>) {
    super(...args)
  }
}
const forwarded: OrderRejectedError = new ForwardingError("Rejected.", undefined)
void forwarded

const dataArgs: ConstructorParameters<typeof UserNotFoundError> = [1, undefined]
const optionalDataArgs: ConstructorParameters<typeof RetryErrorBase> = [undefined, undefined]
void [dataArgs, optionalDataArgs]

// @ts-expect-error The data is a number.
new UserNotFoundError("1")

// @ts-expect-error The message is required.
new OrderRejectedError({})

// @ts-expect-error The message is required.
new OrderRejectedError(undefined, { cause: new Error() })

// @ts-expect-error The result cannot contain a UserBlockedError.
ignoreBlocked(new UserNotFoundError(1))

// @ts-expect-error UserBlockedError has no handler.
matchError(errors, { UserNotFoundError: () => 404 })
