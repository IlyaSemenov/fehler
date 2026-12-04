# Expected errors as values, unexpected errors thrown

fehler serves expected errors: outcomes of business logic that the caller must handle, such as a missing user or a declined payment.
A function returns them in a union with its result, and TypeScript makes the caller exclude them before it uses the result.
Unexpected errors, such as an unreachable database or a bug, stay exceptions that propagate to the code that reports them.

```ts
async function getActiveUser(id: number): Promise<User | UserNotFoundError | UserBlockedError> {
  const user = await db.users.find(id) // a failed query throws
  if (!user) {
    return new UserNotFoundError(id)
  }
  return user.blocked ? new UserBlockedError() : user
}
```

The API therefore never turns an exception into a value on its own, and never treats a native error, whose `name` is a plain `string`, as an expected one.

The alternatives:

- Every failure as a value, as `errore` offers with `try`, which returns an exception that is an `Error` wrapped in `UnhandledError`, would let a caller handle a failed query like a missing user.
  But a caller rarely recovers from an unexpected error, so every return type would carry errors that callers only pass on, and an exception caught as a value stops propagating to the code that reports it.
- A `Result` wrapper, as `neverthrow` returns, would keep values and errors apart even when a value is itself an `Error`.
  But a plain union with `instanceof` already narrows, while with a wrapper the producer must build a success or an error variant and the consumer must extract the value when it needs it.
- Combinators over the union, such as `map`, `andThen`, and `unwrap` of `errore`, which work on `T | Error` without a wrapper, would chain operations without a check between them.
  But they add operations to the API beside `if` and `instanceof`, which do the same.
