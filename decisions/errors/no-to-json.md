# No `toJSON`

Errors of defined classes have no `toJSON` method: fehler defines errors, not their wire format.
As with native errors, `JSON.stringify` omits `name`, `message`, `stack`, and `cause`, and includes enumerable own properties, such as `data` and fields of the subclass:

```ts
JSON.stringify(new UserNotFoundError(42)) // '{"data":42}'
JSON.stringify(new ForbiddenError()) // '{"status":403}'
```

An application selects the properties that each boundary needs, or defines `toJSON` in its own classes.

The alternatives:

- A `toJSON` that adds `name`, `message`, `cause`, and `stack` to the enumerable own properties, as `TaggedError` of `errore` has, would keep the name and the message wherever an error reaches JSON, such as in a log, a job payload, or a response built by hand.
  But boundaries need different properties: a log wants the stack and the cause, while a response to a client usually leaves them out, and the message or the data of an expected error may hold what its recipient must not see, such as a token in `` `Invalid token: ${token}` ``.
  Error-aware loggers can serialize errors without relying on `toJSON`.
  A format of the package would apply implicitly wherever an error is nested in a serialized object, and an application would have to strip it for each response.
  It would also change the JSON of existing errors, which would gain the message and the stack, and a `toJSON` of known properties alone would drop fields of subclasses, such as `status`.
- A `toJSON` that serializes the cause chain without cycles would still serialize the data as it is, and the data may hold cycles, a `BigInt`, which `JSON.stringify` rejects, or values that JSON does not keep, such as a `Map`.
- An explicit `serializeError` function would avoid the implicit format.
  But it would bring the same choice of properties and the same handling of data into the package, while an application writes the serializer that its boundaries need in a few lines.

`structuredClone` and `postMessage` do not call `toJSON`.
They do not preserve custom error classes, and preservation of additional properties, such as `data`, is not guaranteed.
