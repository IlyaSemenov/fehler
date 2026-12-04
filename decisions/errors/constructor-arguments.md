# Constructor arguments chosen by the definition

The definition decides the constructor arguments: a class with a message string takes the options alone, a class without a message takes the options with the [required message](required-message.md), and a class with a message function takes the data first, then the options.

```ts
// A class with a message string
new UserBlockedError({ message: "User is blocked until tomorrow." })

// A class with a message function
new EmailTakenError(email, { cause: uniqueViolation })
```

Whether the message is a function decides the positions of the data and the options, so the constructor never inspects its arguments, and data of any shape, such as `{ message: string }`, cannot be taken for the options.

The alternatives:

- One shape for every class, such as `(data?, options?)`, would not change when a class gains data.
  But a class without data would need `new UserBlockedError(undefined, { cause })`.
- The options mixed into the data, as `errore` does with `new NotFoundError({ id, cause })`, would take one object.
  But `cause` and `message` would be reserved names of the data, and data that is not an object could not take options.
- A message string as the first argument, as `new Error(message, options)` takes, would mirror the native constructor.
  But it would clash with data that is a string.
