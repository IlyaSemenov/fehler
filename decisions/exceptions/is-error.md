# `isError` by `Error.isError`

`isError` checks a value with `Error.isError` where the runtime has it, which also recognizes an error created in another realm, such as an iframe or a `node:vm` context, and with `instanceof Error` elsewhere.

The alternatives:

- `instanceof Error` alone would behave the same in every runtime.
  But it fails for an error of another realm, whose prototype chain leads to another `Error`, and the caller would take the error for a result.
