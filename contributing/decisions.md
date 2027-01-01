# Decisions

## Scope

- [Expected errors as values, unexpected errors thrown](decisions/scope/expected-and-unexpected-errors.md): the package serves errors that the caller must handle, rather than every failure or a `Result` type with its combinators.

## Defining errors

- [A base class to extend](decisions/errors/base-class-to-extend.md): `class X extends defineError(...)`, a value and a type of one name with a body for members, rather than a class assigned to a constant, which needs a type alias.
- [A literal `name` as the discriminant](decisions/errors/literal-name.md): the native `name`, rather than a `_tag` of its own.
- [The message built by a function](decisions/errors/message-function.md): a function of the data of a declared type, rather than a template with `$param` placeholders or the data type as a type argument.
- [A computed message in an object](decisions/errors/computed-message.md): `{ message: () => ... }` for a message without data that is computed for each error, rather than a function without parameters, which the runtime cannot reliably tell from a function of the data, or a constructor in each class.
- [Data under `error.data`](decisions/errors/data-property.md): the constructor argument stored in one property, rather than its properties copied onto the error, and named `data`, rather than `details`, `context`, or `params`.
- [A message function of one parameter](decisions/errors/message-function-of-one-parameter.md): several values as one object, rather than a parameter for each, and a type error for other arities and for a parameter without a type, at the cost of generic formatters.
- [Constructor arguments chosen by the definition](decisions/errors/constructor-arguments.md): a message first, as `new Error` takes it, or the options alone for a class without data, and the options after the data for a class with data, rather than the message in the options alone, one shape for every class, or the options mixed into the data.
- [Constructor overloads with a union signature last](decisions/errors/constructor-overloads.md): each form of the arguments of a class without data as an overload, and both as the last signature, rather than the union signature alone, which does not fit `abstract new (...args: never[]) => Error`, or the overloads alone, which lose a form in `ConstructorParameters`.
- [A required message for a class without a default one](decisions/errors/required-message.md): the message is required at construction, and `""` declares an empty default, rather than defaulting to an empty string or the error name, using a marker in `defineError`, or a message function that returns its parameter.
- [The name on the instance](decisions/errors/name-on-the-instance.md): an own property that is not enumerable, rather than a property of the prototype, so that Bun starts the stack with it.
- [Brands for the errors of a library](decisions/errors/brands-of-library-errors.md): `brandErrorClass` for any error class and `defineBrandedError` for a class of `defineError`, rather than one of them alone, an option of `defineError`, a key of the error name alone, or predicates instead of `instanceof`.
- [No fingerprint](decisions/errors/no-fingerprint.md): the name already groups errors, rather than a `fingerprint` of the name or of the name and a message template.
- [No `toJSON`](decisions/errors/no-to-json.md): errors serialize to JSON as native errors do, so that each application chooses which properties to send.

## Matching errors

- [Only errors with literal names in `matchError`](decisions/matching/named-errors-only.md): a union with a native error or a template name is a type error and an error without an own handler is thrown, rather than a fallback handler or `undefined`.
- [Handlers typed by their results](decisions/matching/handler-types.md): a type argument of the result of each name, rather than of the handlers object, which loses the types of their parameters or accepts handlers of other names.
- [`findCauseBy` beside `findCause`](decisions/matching/find-cause-by.md): a function of its own that finds a cause by a predicate, rather than a predicate or an error name as the second argument of `findCause`, or a helper for cancellation.

## Catching and throwing exceptions

- [`trySync` with a required `onThrow`](decisions/exceptions/try-sync.md): the caller chooses which exception becomes which expected error, rather than a default wrapper, a filter by class, or no function at all; and no `tryAsync`, since `.catch` does the same for a promise.
- [`isError` by `Error.isError` or `instanceof Error`](decisions/exceptions/is-error.md): either check recognizes an error, rather than `instanceof Error` alone, or `Error.isError` alone where the runtime has it, which misses a `DOMException` in Bun.
- [`throwIfError` for an error that the caller cannot handle](decisions/exceptions/throw-if-error.md): one expression that returns the value or throws the error unchanged, rather than a check by the caller, an error that wraps it, or a function that also takes a promise; and not named `orThrow` or `unwrap`.
- [`ignoreErrorOfType` and `ignoreError` for an error that does not matter](decisions/exceptions/ignore-error.md): one takes the classes to ignore and keeps other errors in the type, and the other ignores every error of a result, rather than only `void`, one function for both, error names, or the result and the classes in one call.

## Linting

- [The lint plugin as a subpath of the package](decisions/linting/plugin-entry-point.md): `fehler/eslint` rather than a package of its own; its declarations use types of their own, so that consumers type-check them without installing ESLint.
- [A suggestion rather than an autofix](decisions/linting/suggestion-rather-than-autofix.md): `consistent-error-name` replaces the error name with the class name on request, rather than on `--fix` or by renaming the class.
- [A lint rule for discarded errors that needs type information](decisions/linting/discarded-error-rule.md): `no-discarded-error` works only in ESLint and throws without types, rather than no rule, a rule that works without types, or one that passes silently; it accepts an explicit `void`.

## Testing

- [Package tests on the sources](decisions/testing/package-tests-on-sources.md): `paths` resolves the package name to `src/`, and a package test of its own checks the packed package as a consumer installs it, rather than every test on the built package.
