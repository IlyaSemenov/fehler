# A computed message in an object

A default message without data may depend on the current request, such as on the language of the user, so it must be computed when the error is created rather than when the module loads.
`defineError` takes the function that computes it in an object, and the class is otherwise the same as one with a static message:

```ts
// Chosen
class UserBlockedError extends defineError("UserBlockedError", {
  message: () => t("User is blocked."),
}) {}
new UserBlockedError({ cause })

// Alternative: a function without parameters
class UserBlockedError extends defineError("UserBlockedError", () => t("User is blocked.")) {}

// Alternative: a constructor of the subclass
class UserBlockedError extends defineError("UserBlockedError") {
  constructor(message: string = t("User is blocked."), options?: ErrorOptions) {
    super(message, options)
  }
}
```

The object takes only a function that can be called without arguments, and it never gets the data: a static message and a function of the data have a form of their own.

The alternatives:

- A function without parameters would be the shortest, and the types tell it from a function of the data.
  But the constructor must also tell them apart, to know whether its first argument is the data, and has only `message.length`.
  It is also 0 for functions that the types accept as functions of the data: one with a default parameter, a wrapper with a rest parameter of one argument, such as `(...args: [id: string]) => format(...args)`, and a function that ignores the data, such as `() => "Failed."` of the type `(id: string) => string`.
  Their errors would silently lose the data that the types promise.
- A constructor of the subclass needs nothing from the library.
  But every such class would repeat it, and it takes a cause alone only as `new UserBlockedError(undefined, { cause })`, unless it repeats the overloads too.
- A function of an ignored parameter, as `(_: void) => t("User is blocked.")`, needs nothing from the library either.
  But its errors have `data`, and a cause alone also needs `undefined` before it.
- A function of its own, such as `defineComputedError`, would need no object.
  But `defineBrandedError` would need a counterpart too.
