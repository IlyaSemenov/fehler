# The message built by a function

To include data in the message, `defineError` takes a function that builds the message from the data:

```ts
// Chosen
class FileTooLargeError extends defineError(
  "FileTooLargeError",
  (data: { size: number; limit: number }) =>
    `File of ${(data.size / 1024).toFixed(1)} KB exceeds the limit of ${data.limit / 1024} KB.`,
) {}

// Alternative: a template of errore
class FileTooLargeError extends createTaggedError({
  name: "FileTooLargeError",
  message: "File of $size KB exceeds the limit of $limit KB.",
}) {}
```

The function uses the language: any parameter type, formatting and conditions inside the message, and an editor that renames and completes the data.

The type of the parameter declares the data independently of the message.
Handlers can read fields that the message omits, such as whether to retry, and the values unformatted, directly from `error.data`.
The cost is that each field that the message shows is named twice: in the type and in the message.

The alternatives:

- A template with `$param` placeholders, as `errore` uses, would declare the data and the message in one string, shorter for a message that only inserts values.
  But the types of the placeholders are only `string | number`, a value cannot be formatted in the template, adding, removing, or renaming a placeholder changes the data that handlers read, and the library needs a parser of the template in types and at runtime.
- The data type as a type argument would only move the annotation, and TypeScript does not support partial type argument inference, so the name would need to be repeated or lose its literal type:

  ```ts
  class FileTooLargeError extends defineError<"FileTooLargeError", { size: number; limit: number }>(
    "FileTooLargeError",
    data => `File of ${data.size} B exceeds the limit of ${data.limit} B.`,
  ) {}
  ```

  A curried call, such as `defineError("FileTooLargeError").withData<{ size: number; limit: number }>(...)`, would avoid the repetition at the cost of a second way to define the same error, and would be no shorter than the annotation.

- Inferring the data type from the body of the message function would need no annotation.
  But TypeScript does not infer the type of a parameter from how the body uses it, and with the signature of `defineError` an unannotated parameter gets the contextual type `never`.
