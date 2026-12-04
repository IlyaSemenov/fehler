# A required message for a class without a default one

A class defined without a message requires one in the constructor options, and a class whose errors need no message is defined with an empty one:

```ts
class OrderRejectedError extends defineError("OrderRejectedError") {}
new OrderRejectedError({ message: "The store is closed on Sundays." })

class CancelledError extends defineError("CancelledError", "") {}
new CancelledError()
```

A message left out of the definition is decided where the error is created, so the types catch a forgotten one, such as `new OrderRejectedError({ cause })`, which would show users an empty message.

The alternatives:

- An empty message for a class defined without one, as `new Error()` has, would need no second argument for an error that its name describes.
  But a class whose every error needs a message of its own would accept a construction without it.
- The name as the default message would never leave the message empty.
  But the stack and `String(error)` would repeat it, such as `CancelledError: CancelledError`, an error tracker would show it as both the type and the value, and code that shows `error.message` to users would show an identifier.
- A marker in `defineError`, such as `defineError(name, null)`, would require the message without changing the meaning of a class without one.
  But users would have to learn a value that means nothing on its own, while leaving the message out already says that the definition has none.
- A constructor of the subclass that takes the message first, as `new Error(message, options)` does, needs nothing from the package.
  But every such class would repeat the constructor, and the message would be passed apart from the options of other classes.
- A message function that returns its parameter, as `(message: string) => message`, requires the message without a constructor.
  But it copies the message into `error.data`, which then means nothing of its own.
