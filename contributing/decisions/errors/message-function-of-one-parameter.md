# A message function of one parameter

A message function that `defineError` takes directly has exactly one parameter, the data, possibly optional, of any type; several values go in one object.

```ts
// Chosen
class OutOfRangeError extends defineError(
  "OutOfRangeError",
  (data: { min: number; max: number }) => `Out of ${data.min}..${data.max}.`,
) {}
new OutOfRangeError({ min: 1, max: 10 }, { cause })

// Alternative: a parameter for each value
class OutOfRangeError extends defineError(
  "OutOfRangeError",
  (min: number, max: number) => `Out of ${min}..${max}.`,
) {}
new OutOfRangeError(1, 10, { cause })
```

A function of no parameters, of an optional second parameter, or of a rest parameter of any number of arguments is a type error; a message computed without data [goes in an object](computed-message.md).
So is an unannotated parameter of a function written in the call, whose type would be `never`; a default parameter there needs an annotation too, such as `(attempt: number = 1) => ...`.

The alternatives:

- A parameter for each value would read like a native constructor.
  But `error.data` could only be an unnamed tuple, such as `error.data[1]`, which reads poorly and breaks silently when the parameters are reordered.
  And the constructor could not tell where the data ends and the options begin, since `fn.length` stops at a default parameter, ignores a rest parameter, and counts an optional one.
- The plain type `(data: Data) => string`, which already rejects a second required parameter, would need no check of its own.
  But it accepts a function without parameters, which would take the options for its data, so `new FailedError({ cause })` would compile and lose the cause; and it accepts an optional second parameter and a rest parameter, whose values the constructor would never pass.

The check costs a formatter of a generic factory, such as `(value: T) => string` passed on to `defineError`, which the plain type accepts and the check rejects, since TypeScript cannot resolve whether `T` is `never`.

An unannotated default parameter of a function written in the call, such as `(attempt = 1) => ...`, needs an annotation either way: the check rejects it, and the plain type accepts it with `unknown` data.
