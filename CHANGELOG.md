# fehler

## 2.5.0

### Minor Changes

- 6ed95be: `defineError` and `defineBrandedError` take a default message that is computed for each error, such as a translation: `defineError("UserBlockedError", { message: () => t("User is blocked.") })`.

## 2.4.0

### Minor Changes

- 73c54df: Add `defineBrandedError` and `brandErrorClass` so that `instanceof` recognizes errors created by another copy of the same library.

### Patch Changes

- a691dca: When a handler passed to `matchError` has a wrong name, the type error lists the allowed names.
- a8bf78f: Fix the type error for a message function of two parameters, which asked to annotate its parameter instead of telling that it must take exactly one.

## 2.3.0

### Minor Changes

- 9910707: Add `ignoreError`, which ignores every error of a result, and `ignoreErrorOfType`, which ignores only the errors of the given classes.

## 2.2.0

### Minor Changes

- 3fd173d: Add the `no-discarded-error` lint rule, which reports calls whose returned error is ignored, for ESLint with typescript-eslint.
- 8de745e: Add `throwIfError`, which returns the value of a result or throws its error.

### Patch Changes

- 78a2d44: Fix a missing type error for an error created without data when its message function has a required parameter that accepts `undefined`, such as `(reason: string | undefined) => ...`.

## 2.1.1

### Patch Changes

- 68de1f2: Fix a type error for `undefined` options in the constructor arguments of a class with a message function, such as `ConstructorParameters<typeof UserNotFoundError>`, under `exactOptionalPropertyTypes`.
- deb61aa: Fix a type error when a library that takes `abstract new (...args: never[]) => Error` gets a class defined without a message function.

## 2.1.0

### Minor Changes

- 04a3509: A class defined without a message function also takes the message as the first constructor argument, as `new Error(message, { cause })` does.

## 2.0.0

### Major Changes

- 8ed3bc0: A class defined by `defineError(name)` without a message requires `message` in the constructor options; define a class with an empty default message by `defineError(name, "")`.

### Minor Changes

- b156223: Add `findCauseBy`, which finds an error in the `cause` chain by a predicate, such as an abort by its name `"AbortError"`.

### Patch Changes

- 2908a10: Fix `isError` and `findCause` not recognizing a `DOMException`, such as the reason of an aborted `AbortSignal`, in Bun.

## 1.1.0

### Minor Changes

- 5a88581: Add the `fehler/eslint` lint plugin for ESLint and Oxlint with the `consistent-error-name` rule, which reports an error name that differs from its class name.

## 1.0.0

### Major Changes

- a0e4c8a: Initial release.
