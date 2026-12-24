# Handlers typed by their results

`matchError` infers a type argument `R` that maps each error name to the result of its handler, and types the handlers object as a mapped type of `R`:

```ts
type ErrorHandlers<E extends Error, R> = {
  [Name in keyof R]: Name extends ErrorName<E>
    ? (error: ErrorOfName<E, Name>) => R[Name]
    : { "Use the name of an error of the union": ErrorName<E> }
}

function matchError<E extends Error, R extends { [Name in ErrorName<E>]: unknown }>(
  error: E & NamedErrorsOnly<E>,
  handlers: ErrorHandlers<E, R>,
): R[keyof R]
```

TypeScript infers `R` from the object literal in reverse, so each handler gets the type of its error, the constraint of `R` requires a handler of every name, a handler with any other name is a type error that lists the allowed names, and the result is the union of the results.
`ErrorOfName` picks the errors whose `name` includes the name, rather than `Extract<E, { readonly name: Name }>`, so that the handler of each name of a class whose name is a union of literals, such as one defined with a name of the type `"BadRequestError" | "ConflictError"`, gets that class rather than `never`.

The alternatives:

- A type argument of the handlers object, `H extends HandlersOf<E>`, where `HandlersOf<E>` maps each name of `E` to a function of its error, would be the plain way to type it.
  But in TypeScript 7.0.2 the excess-name check that it needs, `H & Record<Exclude<keyof H, ErrorName<E>>, never>`, loses the contextual types of the handler parameters; without the check, a handler of another name passes.
