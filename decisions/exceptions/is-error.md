# `isError` by `Error.isError` or `instanceof Error`

`isError` recognizes a value as an error when `Error.isError`, where the runtime has it, or `instanceof Error` does.
`Error.isError` also recognizes an error created in another realm, such as an iframe or a `node:vm` context.

The alternatives:

- `instanceof Error` alone would behave the same in every runtime.
  But it fails for an error of another realm, whose prototype chain leads to another `Error`, and the caller would take the error for a result.
- `Error.isError` alone where the runtime has it would follow the standard exactly and not recognize an object that only inherits from `Error.prototype`.
  But Bun's `Error.isError` returns `false` for a `DOMException` ([oven-sh/bun#48579](https://github.com/oven-sh/bun/issues/48579)), such as the reason of an aborted `AbortSignal`, so `isError` and `findCause` would miss it there.
