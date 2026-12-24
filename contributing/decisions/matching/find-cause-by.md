# `findCauseBy` beside `findCause`

`findCause` finds an error in the `cause` chain by its class, and `findCauseBy` by a predicate, for an error that its class does not tell apart, such as a `DOMException` named `"AbortError"`.
Both follow the chain in the same way.
A type guard as the predicate gives the error its type, and a predicate that returns a boolean gives an `Error`.

```ts
findCause(error, UserNotFoundError) // UserNotFoundError | undefined
findCauseBy(error, e => e.name === "AbortError") // Error | undefined
```

The alternatives:

- A predicate as the second argument of `findCause` would keep one function.
  But a class and a predicate are both functions, and telling them apart, such as by `prototype instanceof Error`, fails for `Error` itself, whose prototype is not an instance of itself, and for an error class of another realm.
- An error name as the second argument of `findCause`, such as `findCause(error, "AbortError")`, would be shorter, unambiguous at runtime, and match the name that fehler uses as the discriminant.
  But it finds an error only by its name, while a predicate also checks other properties, such as `code` or `status`, and checks the name in one arrow function.
- A helper for cancellation, such as `isAbortError(error)`, would make the common check shortest.
  But it handles only cancellation, and every other error that its class does not tell apart would need a helper of its own.
