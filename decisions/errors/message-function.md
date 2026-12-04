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

The alternatives:

- A template with `$param` placeholders, as `errore` uses, would declare the data and the message in one string, shorter for a message that only inserts values.
  But the types of the placeholders are only `string | number`, a value cannot be formatted in the template, and the library needs a parser of the template in types and at runtime.
