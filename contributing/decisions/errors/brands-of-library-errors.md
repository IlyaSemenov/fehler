# Brands for the errors of a library

An application and one of its dependencies can load separate copies of a library, even of one version.
Each copy has classes of its own, so `error instanceof RetryError` is false for an error that the other copy created.
`brandErrorClass` takes any error class and a key, and returns a base class whose constructor marks its errors with a brand, and whose `Symbol.hasInstance` also recognizes them by the brand.
`defineBrandedError` combines `defineError` and `brandErrorClass` in one call and builds the key from the package and error names:

```ts
// Chosen
class RetryError extends brandErrorClass(Error, "my-queue.RetryError") {}
class BatchError extends brandErrorClass(AggregateError, "my-queue.BatchError") {}
class JobNotFoundError extends defineBrandedError(
  "my-queue",
  "JobNotFoundError",
  (id: number) => `Job ${id} not found.`,
) {}

// Alternative: `brandErrorClass` alone
class JobNotFoundError extends brandErrorClass(
  defineError("JobNotFoundError", (id: number) => `Job ${id} not found.`),
  "my-queue.JobNotFoundError",
) {}

// Alternative: an option of `defineError`
class JobNotFoundError extends defineError(
  "JobNotFoundError",
  (id: number) => `Job ${id} not found.`,
  { packageName: "my-queue" },
) {}

// Alternative: a predicate
if (isRetryError(error)) {
  // ...
}
```

The brand is an own property of the error that is not enumerable, with the key `Symbol.for(key)` and the value `true`.
To preserve recognition across versions of fehler, even major releases must keep the brand format and the key that `defineBrandedError` builds.

The returned class and the classes that extend it directly share the brand, so each class that extends it recognizes the errors of all of them.
The brand of an error of another copy does not tell which of them created it, so the documentation asks to extend the result of each call with one class and not to use the result itself.

The alternatives:

- `brandErrorClass` alone would be one function to learn.
  But a class of `defineError` would need two nested calls and its name in both of them.
- `defineBrandedError` alone would be one function too.
  But a library also needs brands for classes that `defineError` does not define, such as one that extends `AggregateError` or another branded class, or keeps its fields on the error rather than in `error.data`.
- An option of `defineError` would need no second function to define errors.
  But a class without a default message would need `undefined` in place of the message before the options.
- The whole key as an argument of `defineBrandedError` would let a library rename an error and keep its key.
  But the name would be written twice, and `brandErrorClass` already takes a key of its own for such a class.
- A key of the error name alone would not need the package name.
  But unrelated libraries define errors of one name, such as `NotFoundError`, and an error of one would be an instance of the class of the other, with other fields.
- Predicates, such as `isRetryError(error)`, would say what they check and leave `instanceof` the ordinary check of the prototype chain.
  But users would have two checks of one class, and `instanceof`, which test assertions, `findCause`, and `ignoreErrorOfType` also use, would work with one copy and fail with two.
