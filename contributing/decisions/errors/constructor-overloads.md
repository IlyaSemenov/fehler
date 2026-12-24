# Constructor overloads with a union signature last

The constructor type of a class without data declares each form of its [arguments](constructor-arguments.md) as an overload, and then both forms as one signature that takes a union of tuples:

```ts
export interface NamedErrorClass<Name extends string> {
  new (options?: DefinedErrorOptions): NamedError<Name>
  new (message: string | undefined, options?: ErrorOptions): NamedError<Name>
  new (
    ...args:
      | [options?: DefinedErrorOptions]
      | [message: string | undefined, options?: ErrorOptions | undefined]
  ): NamedError<Name>
}
```

The overloads let the class fit `abstract new (...args: never[]) => Error`, the type that libraries take for any error class, such as in a map of errors to their classes.
The last signature gives `ConstructorParameters` both forms, so that a subclass can forward its arguments:

```ts
class LoggedError extends OrderRejectedError {
  constructor(...args: ConstructorParameters<typeof OrderRejectedError>) {
    super(...args)
    log(this)
  }
}
```

The overloads cost a call through a union of the class with another class that declares overloads of its own, such as `new (flag ? OrderRejectedError : OtherError)("Rejected.")`: TypeScript does not resolve a call of a union whose several members have overloads.
A union of fehler classes, or of a fehler class and a native error class, takes a call with arguments that every member takes.

The alternatives:

- The union signature alone would give both forms in one signature, which the editor shows as one.
  But an array of arguments, such as `never[]`, is not assignable to a union of tuples of fixed lengths, so the class would not fit `abstract new (...args: never[]) => Error`.
- The overloads alone would declare each form once.
  But `ConstructorParameters` takes the last overload, so a subclass that forwards its arguments would lose the other form.
