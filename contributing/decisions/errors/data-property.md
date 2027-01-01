# Data under `error.data`

An error of a class with a message function of the data keeps the argument of its constructor as `error.data`:

```ts
const error = new PaymentDeclinedError({ orderId: "A-1", retryable: true })
error.data.retryable // true
```

The data may hold values that the message does not show, and it can be any type, such as the number of `new UserNotFoundError(42)`.

The alternatives:

- Copying the properties of the data onto the error, as `errore` does, would read shorter, such as `error.retryable`.
  But a property could clash with the members of `Error`, such as `name`, `message`, `stack`, and `cause`, so some names would be reserved, and data that is not an object could not be kept.
- The name `details` would say what the property holds in the words of the documentation.
  But `detail` of problem details (RFC 9457) is a human-readable string, a second message, which `error.details` would suggest.
- The names `context` and `params` would suggest the context of a request or the parameters of a call.
