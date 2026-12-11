# `ignoreErrorOfType` and `ignoreError` for an error that does not matter

An error can be fine for a caller, such as "already exists" when it only needs the thing to exist.
`ignoreErrorOfType` creates a function that returns `undefined` for an error of the given classes, and any other value or error unchanged.
`ignoreError` takes a result, as `throwIfError` does, and returns `undefined` for any error.

```ts
await createAccount(data).then(ignoreErrorOfType(AccountExistsError))
await recordVisit(page).then(ignoreError)
```

The errors that `ignoreErrorOfType` keeps stay in the type, so `no-discarded-error` reports an error added to the return type later.
With `strictFunctionTypes`, an error that the result cannot contain is a type error in `.then`, so that the list does not keep stale classes.
With it, neither function accepts in `.then` a result of a type parameter, such as `T | AccountExistsError`, and neither does `throwIfError`.

The alternatives:

- Only `void`, as in `void (await createAccount(data))`, would keep the API smaller.
  But it also drops the errors added later and the value.
- No `ignoreError`, only `ignoreErrorOfType`, would make every caller name what it ignores, rather than offer the shorter call that also ignores the errors added later.
  But `void` already drops every error, and does not say that it drops an error or keep the value.
- Error names, as in `ignoreErrorOfType("AccountExistsError")`, would need no import of the class and let the editor complete the names, as in `matchError`.
  But it would also ignore an error of another class with that name, unlike `instanceof` and `findCause`, and in `const ignoreExisting = ignoreErrorOfType("AccountExistsError")` there is no result to complete or check the name against.
- The result and the classes in one call, as in `ignoreErrorOfType(result, AccountExistsError)`, would read better for a result that is not a promise.
  But for a promise it would wrap the call, as in `ignoreErrorOfType(await createAccount(data), AccountExistsError)`, rather than follow it, as `.then(throwIfError)` does.

## Two functions

One `ignoreError` for both would have a single name to learn.
But each form of it has a cost:

- `.then(ignoreError())` to ignore every error would differ from `.then(throwIfError)`, and a list of classes that happens to be empty, as in `ignoreError(...classes)`, would ignore every error.
- `.then(ignoreError)` beside `.then(ignoreError(AccountExistsError))` would make one function take either a result or classes and guess which it got.

The other names of `ignoreErrorOfType`:

- `ignoreOnly` would be shorter.
  But it does not say that it ignores an error, and the editor does not list it beside `ignoreError`.
- `ignoreErrors` would be shorter too.
  But it would differ from `ignoreError` in one letter and seem to ignore more rather than less.

## Only classes of errors with literal names

A class whose errors have no literal name, such as `TypeError` or an application's own `class AppError extends Error`, is a type error in `ignoreErrorOfType`.

Accepting any class of errors would ignore errors by their common base class.
But TypeScript compares types by their structure, so ignoring a `TypeError` would also remove every other error from the type of the result, while the result still contains it.
