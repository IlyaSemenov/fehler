# fehler

_German for “error” or “mistake”._

**Typed errors for TypeScript: expected failures as values, unexpected failures as exceptions.**

Native `Error` classes, typed error data, and exhaustive matching.
No `Result` wrappers, no dependencies.

```ts
import { defineError } from "fehler"

class UserNotFoundError extends defineError(
  "UserNotFoundError",
  (id: number) => `User ${id} not found.`,
) {}

async function getUser(id: number): Promise<User | UserNotFoundError> {
  const user = await db.users.find(id)
  return user ?? new UserNotFoundError(id)
}

const user = await getUser(42)
if (user instanceof UserNotFoundError) {
  console.error(user.message)
} else {
  console.log(user.email)
}
```

Not every failure should be an exception:

- An expected error is a failure that the caller handles as part of its logic, such as a missing user, a taken email, or a declined payment.
  Return it as a value: its type is part of the function contract, and TypeScript lets the caller use the result only after it rules out the errors.
- An unexpected error is one that the caller cannot recover from, such as an unreachable database or a bug.
  Throw it as usual, and let it propagate to the code that reports it and fails the request.

The same error can be expected by one caller and unexpected by another, which then throws it.

A library can return such errors from its public API without making its users adopt fehler: they narrow the result with `instanceof`, as for any error.
To make this check reliable, [brand the errors of a library](#brand-the-errors-of-a-library).

## Install

```sh
npm install fehler
```

fehler runs on Node.js 18 or newer, Bun, Deno, and current browsers.
The package is published as ESM only.

The type definitions require TypeScript 5.0 or newer with `strictNullChecks`.

## Define errors

Define a class for each expected error: extend the class that `defineError` returns, with the error name and its message.

```ts
import { defineError } from "fehler"

export class UserBlockedError extends defineError("UserBlockedError", "User is blocked.") {}
```

Use the class both as a constructor and as a type.
Its errors are native `Error` instances.
Their `name` has the literal type `"UserBlockedError"`.

Repeat the class name in the string.
Minification may change class names, but the string keeps the error name stable.
The [lint plugin](#linting) reports a string that differs from the class name.

Give each class a name of its own.
TypeScript tells errors of the same shape apart only by their names.

### Include data about the failure

An error often needs data about the failure, such as the id of the user that was not found.
Instead of the message, pass a function that builds it from the data.
Create the error with the data, and read it from `error.data`:

```ts
export class UserNotFoundError extends defineError(
  "UserNotFoundError",
  (id: number) => `User ${id} not found.`,
) {}

const error = new UserNotFoundError(42)
error.message // "User 42 not found."
error.data // 42
```

The constructor takes the [options](#override-the-message-or-attach-a-cause) after the data:

```ts
new UserNotFoundError(42, { cause })
```

Pass several values as one object.
Include the data that the code handling the error needs, even if the message does not show it:

```ts
export class PaymentDeclinedError extends defineError(
  "PaymentDeclinedError",
  (data: { orderId: string; retryable: boolean }) => `Payment for order ${data.orderId} declined.`,
) {}

const result = await payOrder(order)
if (result instanceof PaymentDeclinedError && result.data.retryable) {
  await schedulePayment(order)
}
```

### Translate the message

To show the message in the language of the user, translate it when the error is created: pass `message` as a function in an object.
For example, with [wortlaut](https://ilyasemenov.github.io/wortlaut/), where the English text in the code is the translation key:

```ts
import { defineError } from "fehler"
import { t } from "wortlaut"

export class UserBlockedError extends defineError("UserBlockedError", {
  message: () => t("User is blocked."),
}) {}

const error = new UserBlockedError()
error.message // "Benutzer ist gesperrt." for a German user
```

If you [pass a message to the constructor](#override-the-message-or-attach-a-cause), the function does not run.

If the error has [data](#include-data-about-the-failure), translate the message directly in the function that builds it from the data:

```ts
export class EmailTakenError extends defineError(
  "EmailTakenError",
  (email: string) => t`Email ${email} is taken.`,
) {}
```

Create the error while the language of the user is set: the message does not change after that.
On a server, [run each request in its language](https://ilyasemenov.github.io/wortlaut/locale#use-a-different-language-for-each-request); the Nuxt module of wortlaut does it for you.

### Add an HTTP status or other properties

Declare the properties that all errors of a class share in the class body:

```ts
export class ForbiddenError extends defineError("ForbiddenError", "Access denied.") {
  readonly status = 403
}
```

### Override the message or attach a cause

Pass the message and the options to the constructor, as to `new Error`.
The message replaces the message of the class, and `cause` keeps the exception that led to the error as the native `error.cause`:

```ts
new UserBlockedError("User is blocked until tomorrow.", { cause })

// A cause alone keeps the message of the class.
new UserBlockedError({ cause })
```

Alternatively, pass the message in the options together with the cause, such as `new UserBlockedError({ message, cause })`.

A class whose errors have [data](#include-data-about-the-failure) takes the data first, and the message in the options:

```ts
new EmailTakenError(email, { message: "Email is taken by a deleted account.", cause })
```

When every error of a class needs a message of its own, omit the message in `defineError` and pass it to the constructor:

```ts
export class OrderRejectedError extends defineError("OrderRejectedError") {}

new OrderRejectedError("The store is closed on Sundays.")
```

When the name says everything about an error, give the class an empty message, and create its errors without arguments:

```ts
export class CancelledError extends defineError("CancelledError", "") {}

new CancelledError()
```

### Build the message from the cause

When the message depends on the exception that led to the error, define a constructor that takes the exception.
For example, when a payment library throws `CardError`:

```ts
const declineMessages = {
  expired_card: "Card has expired.",
  insufficient_funds: "Not enough money on the card.",
}

export class CardDeclinedError extends defineError("CardDeclinedError") {
  constructor(cause: CardError) {
    super(declineMessages[cause.code], { cause })
  }
}

new CardDeclinedError(cardError)
```

When the code handling the error needs `cardError.code` too, make it the [data](#include-data-about-the-failure) of the error:

```ts
export class CardDeclinedError extends defineError(
  "CardDeclinedError",
  (code: CardError["code"]) => declineMessages[code],
) {}

const error = new CardDeclinedError(cardError.code, { cause: cardError })
error.data // "expired_card"
```

Do not pass the whole `cardError` as the data: unlike the cause, the data is included in `JSON.stringify(error)`, which may leak card details.

### Send an error as JSON

Select the properties to send:

```ts
const error = new UserNotFoundError(42)

JSON.stringify({ name: error.name, message: error.message, userId: error.data })
```

As with native errors, `JSON.stringify(error)` omits `name`, `message`, `stack`, and `cause`, but includes enumerable own properties, such as `data` and fields like `status`.
To serialize every error of a class in one way, define a `toJSON` method in the class body.

### Brand the errors of a library

When you publish a library whose users check its errors with `instanceof`, define them with `defineBrandedError`, which takes the name of your package before the arguments of `defineError`:

```ts
import { defineBrandedError } from "fehler"

export class JobNotFoundError extends defineBrandedError(
  "my-queue",
  "JobNotFoundError",
  (id: number) => `Job ${id} not found.`,
) {}
```

An application and one of its dependencies may load separate copies of your library, even of the same version.
Each copy has its own `JobNotFoundError`, and without the brand, `error instanceof JobNotFoundError` is `false` for an error that the other copy created.

To brand a class that `defineError` does not define, such as one that extends `AggregateError` or another branded class, extend the result of `brandErrorClass`.
Pass the base class and a key that combines the package name and the error name:

```ts
import { brandErrorClass } from "fehler"

export class RetryError extends brandErrorClass(Error, "my-queue.RetryError") {
  readonly delay: number

  constructor(message: string, options: ErrorOptions & { delay: number }) {
    super(message, options)
    this.delay = options.delay
  }
}

export class BatchError extends brandErrorClass(AggregateError, "my-queue.BatchError") {}
```

- Do not change the package name, the error name, or the key that you pass between versions: copies of different versions recognize the errors of each other by them.
- Extend the result of each call with one class, and do not use the result as an error class itself: `instanceof` does not tell apart the errors of classes that share a call.
- Brand a subclass of a branded class with a key of its own.
  Without one, `instanceof` of the subclass recognizes only the errors of its own copy.
- Keep the fields of the errors compatible between versions: the other copy may have another version of your library, whose errors lack the members that you add later.

## Return expected errors

Return an expected error instead of throwing it, and declare it in the return type.
Let unexpected errors, such as a failed query, throw:

```ts
async function getActiveUser(id: number): Promise<User | UserNotFoundError | UserBlockedError> {
  const user = await db.users.find(id)
  if (!user) {
    return new UserNotFoundError(id)
  }
  return user.blocked ? new UserBlockedError() : user
}
```

TypeScript lets the caller use the value only after it rules out the errors:

```ts
const user = await getActiveUser(id)
if (user instanceof Error) {
  return user
}
console.log(user.email)
```

To also recognize errors created in another realm, such as an iframe or a `node:vm` context, check `isError(user)` instead of `user instanceof Error`; it does so where the runtime has `Error.isError`.

When the caller cannot handle an expected error, throw it with `throwIfError`:

```ts
import { throwIfError } from "fehler"

const user = await getActiveUser(session.userId).then(throwIfError)
console.log(user.email)
```

Call it directly on a result that is not a promise, such as `throwIfError(parseAge(input))`.

When none of the expected errors matter to the caller, ignore them with `ignoreError`, which replaces an error with `undefined`:

```ts
import { ignoreError } from "fehler"

const user = await getActiveUser(id).then(ignoreError)
// User | undefined
```

To ignore only some errors and keep the others, pass their classes to `ignoreErrorOfType`:

```ts
import { ignoreErrorOfType } from "fehler"

const user = await getActiveUser(id).then(ignoreErrorOfType(UserNotFoundError))
// User | UserBlockedError | undefined
```

> [!WARNING]
> Check the result even when a function returns nothing on success.
> TypeScript does not report an ignored result, so its error is silently lost.
> Enable [`no-discarded-error`](#linting) in ESLint to catch such calls.

For example, `changeEmail` returns `Promise<undefined | EmailTakenError>`:

```ts
// Wrong: reports success even if the email is taken.
await changeEmail(userId, email)
showSuccess("Email changed.")
```

Check the result before you report success:

```ts
const result = await changeEmail(userId, email)
if (result instanceof Error) {
  showError(result.message)
} else {
  showSuccess("Email changed.")
}
```

Where the error is unexpected, such as in the setup of a test, throw it: `await changeEmail(userId, email).then(throwIfError)`.

To reuse the value or the errors of a result in other types, such as the return type of a function that passes the errors on, use `InferValue` and `InferError`:

```ts
type Result = Awaited<ReturnType<typeof getActiveUser>>

type ActiveUser = InferValue<Result> // User
type ActiveUserError = InferError<Result> // UserNotFoundError | UserBlockedError
```

## Handle each error

To turn each error into a result of its own, such as an HTTP response, pass `matchError` a handler for each error name of the union.
It calls the handler for the name of the error and returns its result:

```ts
import { matchError } from "fehler"

function toResponse(error: UserNotFoundError | UserBlockedError) {
  return matchError(error, {
    UserNotFoundError: e => ({ status: 404, message: `No user ${e.data}.` }),
    UserBlockedError: () => ({ status: 403, message: "Your account is blocked." }),
  })
}
```

TypeScript requires a handler for every error of the union, so adding an error to a return type points to every `matchError` that must handle it.

Every error of the union must have a literal name: pass the name to `defineError` as a string literal.
A native error, such as `Error` or `TypeError`, has none: an unexpected error does not belong in a return type.

A `switch` on `error.name` narrows the error just as well, when statements read better than an expression.

## Convert an expected exception into an error

Some exceptions are expected outcomes, such as `new URL` throwing on invalid user input.
Pass the code to `trySync` with a function that turns what it throws into an error value:

```ts
import { trySync } from "fehler"

class InvalidUrlError extends defineError(
  "InvalidUrlError",
  (url: string) => `Invalid URL ${url}.`,
) {}

const url = trySync(
  () => new URL(input),
  cause => new InvalidUrlError(input, { cause }),
)
// URL | InvalidUrlError
```

Wrap only the call that throws the expected exception, so that a bug elsewhere still throws, and rethrow an unexpected exception of the call itself.
`trySync` catches only synchronous exceptions; for a promise, do the same in its `.catch`:

```ts
const user = await db.users.insert({ email }).catch((cause: unknown) => {
  if (isUniqueViolation(cause)) {
    return new EmailTakenError(email, { cause })
  }
  throw cause
})
```

When the message depends on the exception, [build it from the cause](#build-the-message-from-the-cause).

## Find an error in the cause chain

When an error is wrapped as the `cause` of another, such as of an exception that a caller threw, find it with `findCause`.
It returns the first error of the class in the `cause` chain, starting with the error itself:

```ts
import { findCause } from "fehler"

const notFound = findCause(error, UserNotFoundError)
if (notFound) {
  console.log(notFound.data)
}
```

To find an error by its name or another property, use `findCauseBy`.
For example, when its signal is aborted without a reason, `fetch` rejects with a `DOMException` named `"AbortError"`, while other names, such as `"TimeoutError"`, mean other failures:

```ts
import { findCauseBy } from "fehler"

if (findCauseBy(error, e => e.name === "AbortError")) {
  return // The request was cancelled.
}
```

Pass a type guard to narrow the type of the returned error:

```ts
const coded = findCauseBy(
  error,
  (e): e is Error & { code: string } => "code" in e && typeof e.code === "string",
)
console.log(coded?.code)
```

Both functions follow only `cause`, not the `errors` of an `AggregateError`, and stop at a cause that is not an error, such as a plain object.

## Linting

Enable the rules of the lint plugin `fehler/eslint`:

- `consistent-error-name` reports an error name that differs from its class name.
- `no-discarded-error` reports a call that may return an error and whose result is ignored, such as `await changeEmail(userId, email)`.
  It needs type information, so it works in ESLint, but not in Oxlint.
  It can miss an error that a test hook returns, so throw the error there, such as `beforeEach(() => createUser().then(throwIfError))`.

In ESLint, add the plugin to `eslint.config.js` together with typescript-eslint:

```js
import fehler from "fehler/eslint"
import tseslint from "typescript-eslint"

export default [
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true },
    },
    plugins: { fehler },
    rules: {
      "fehler/consistent-error-name": "error",
      "fehler/no-discarded-error": "error",
    },
  },
]
```

In Oxlint, load it as a JS plugin in `.oxlintrc.json`:

```json
{
  "jsPlugins": ["fehler/eslint"],
  "rules": { "fehler/consistent-error-name": "error" }
}
```

To find ignored errors in a project that uses Oxlint, also run ESLint with `no-discarded-error`.

### Fix a mismatched error name

Your editor offers to replace the string with the class name.
`--fix` does not apply it: the replacement changes the runtime `error.name`, and code that matches the old name stops working.
For [`defineBrandedError`](#brand-the-errors-of-a-library), renaming the error also changes its brand, so `instanceof` stops recognizing errors created under the old name.

### Ignore an error on purpose

When the errors of a call do not matter, ignore them with [`ignoreError`](#return-expected-errors):

```ts
await recordVisit(page).then(ignoreError)
```

To ignore only some errors, use `ignoreErrorOfType`.
The rule still reports any other error, such as one that `createAccount` starts to return later:

```ts
await createAccount(data).then(ignoreErrorOfType(AccountExistsError))
```

The rule also accepts `void` before a call, such as `void recordVisit(page)` when you do not wait for the result.

## Acknowledgments

fehler was inspired by [errore](https://github.com/remorses/errore) and its approach to errors as values in TypeScript.
It takes a different approach to defining errors, uses the native `name` property as the discriminant, and lets unexpected exceptions propagate.

## License

MIT
