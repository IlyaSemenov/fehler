# Only errors with literal names in `matchError`

`matchError` takes a union whose errors all have literal names, and a handler for each name:

```ts
function toResponse(error: UserNotFoundError | UserBlockedError) {
  return matchError(error, {
    UserNotFoundError: e => ({ status: 404, message: `No user ${e.data}.` }),
    UserBlockedError: () => ({ status: 403, message: "Your account is blocked." }),
  })
}
```

A union with an error whose `name` is not a finite union of literals is a type error: a plain `string`, such as of `Error` or `TypeError`, since an unexpected error does not belong in a return type, and a template such as `` `Http${number}Error` ``, whose handlers object a mapped type cannot require to have a key, so that `matchError(error, {})` would pass and throw.
If the handlers object has no own property for the name of an error, the error is thrown as it is.
Inherited members, such as `toString`, are not handlers, so a handler declared as a method of a class, rather than in an object literal, is not found.

The alternatives:

- A required handler of native errors under the key `Error`, as `errore` uses, would accept any union.
  But every call would handle errors that a return type should not have, and an error class named `Error` would clash with the key.
- A fallback handler as a third argument, required only when the union has an error without a literal name, would keep the keys to names.
  But it would still accept native errors in return types, which the package leaves thrown.
- A type error for a class whose name is a union of literals, such as `"BadRequestError" | "ConflictError"`, would keep one name to each class.
  But it would need a check of the union in `defineError`, while such a class only needs a handler of each name, each of which gets the class.
- Returning `undefined` for an error without a handler would not throw.
  But the result type would need `undefined` and every caller to handle it, while throwing keeps the result type of the handlers and propagates the error itself.
