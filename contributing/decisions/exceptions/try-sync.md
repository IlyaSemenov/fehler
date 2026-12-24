# `trySync` with a required `onThrow`

`trySync` returns the result of a function, and if it throws, passes the thrown value to `onThrow` and returns its result, which must be an error with a literal name.
`onThrow` chooses which exception becomes which expected error and rethrows the others.

```ts
const url = trySync(
  () => new URL(input),
  cause => new InvalidUrlError(input, { cause }),
)
// URL | InvalidUrlError
```

The alternatives:

- A default for a missing `onThrow`, such as wrapping an exception that is an `Error` in `UnhandledError` as `errore` does, would make the common call shorter.
  But it would turn every such exception, including bugs, into a value.
- A filter by class, such as `trySync(() => new URL(input), TypeError, cause => ...)`, would rethrow the other exceptions without code in `onThrow`.
  But a class does not tell an expected exception from a bug: `TypeError` is also what an access to `undefined` throws, so the filter would give a false sense of safety.
  For a unique violation of PostgreSQL, `onThrow` still has to check the error code, and a class filter helps only if the driver has a suitable error class.
- No `trySync`, leaving `try` and `catch` to the caller, would keep the API smaller.
  But a `try` that assigns the result needs a `let` declared before it, where `trySync` is one expression.
- An `onThrow` that may return any value, such as `null`, would allow a fallback value.
  But it would also allow a native error, which the package does not treat as expected.

There is no `tryAsync`: `promise.catch(cause => ...)` does the same for a promise without a wrapper.
A function that returns a promise, such as `trySync(async () => ...)`, is a type error, since its rejection would not reach `onThrow`.
Accepting it would allow a function that throws synchronously before it creates a promise, but such a call reads as if it caught the rejection too.
The check, `fn: () => T & SyncResult<T>`, also rejects a function of a generic result, as in a wrapper `function wrap<T>(fn: () => T) { return trySync(fn, ...) }`, since TypeScript cannot tell whether `T` is a promise; such a wrapper puts the same check on its own `fn` and passes the type arguments: `trySync<T, E>(fn, ...)`.
