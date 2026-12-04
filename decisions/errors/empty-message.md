# An empty message without a default

A class defined without a message creates errors with an empty message unless the constructor options give one, as `new Error()` does.

The name still identifies the error: `String(error)` and the first line of its stack are the name alone, such as `OrderRejectedError`.

The alternatives:

- The name as the message would never leave the message empty.
  But the stack and `String(error)` would repeat it, such as `OrderRejectedError: OrderRejectedError`, an error tracker would show it as both the type and the value, and code that shows `error.message` to users would show an identifier.
- Requiring the message in the constructor options of such a class would ensure that every error has one.
  But an error that its name describes, such as the error of `defineError("OrderRejectedError")`, would need a message that says nothing more.
