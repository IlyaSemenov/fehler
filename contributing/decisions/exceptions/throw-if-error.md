# `throwIfError` for an error that the caller cannot handle

An error that one caller expects can be unexpected to another, such as to a test that needs the value.
`throwIfError` returns the value of a result and throws its error unchanged.

```ts
const user = throwIfError(findUser(id))
const order = await createOrder(user).then(throwIfError)
```

The alternatives:

- No helper, leaving the caller to `if (user instanceof Error) throw user`, would keep the API smaller and make throwing an error as explicit as returning it.
  But `throw` is a statement, so each result needs a variable and a check of its own, and callers shorten them to a cast, such as `user as User`, which hides the error, or to a check that fails without showing it.
- Wrapping the error in a new one, as `unwrap` of `errore` does, would show in the stack where the caller threw it, rather than only where the error was created.
  But code that recognizes the thrown error by its class or name would have to search its `cause`, unlike with a plain `throw`.
- Accepting a promise too, as `await throwIfError(createOrder(user))`, would give both kinds of results one form.
  But it adds a second return type and a check for a promise at runtime, while `.then` does the same; a promise is a type error instead, since an error that it resolves to would go unnoticed.
- The name `orThrow` would be shorter and follow such names as `findFirstOrThrow`.
  But those functions throw when the value is missing, while `throwIfError` returns `null` and `undefined`.
- The name `unwrap` would be familiar from other libraries, such as `errore`.
  But a result has no wrapper, and the name does not say that the function throws.
