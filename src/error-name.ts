/** Literal names of the errors of a union, without errors whose `name` is a plain `string` or another type of infinitely many strings. */
export type ErrorName<E extends Error> = E extends Error
  ? HasLiteralName<E> extends true
    ? E["name"]
    : never
  : never

/** Errors of a union whose `name` is a plain `string`, such as a native `Error`, or another type of infinitely many strings, such as `` `Http${number}Error` ``. */
export type UnnamedError<E extends Error> = E extends Error
  ? HasLiteralName<E> extends true
    ? never
    : E
  : never

/** Type that a union of errors with literal names satisfies, and that names the unnamed errors of another union in its type error. */
export type NamedErrorsOnly<E extends Error> = [UnnamedError<E>] extends [never]
  ? unknown
  : { "Every error must have a literal name": UnnamedError<E> }

/** Errors of a union that may have the given name, including an error whose `name` is a union of literals. */
export type ErrorOfName<E extends Error, Name extends string> = E extends Error
  ? Name extends E["name"]
    ? E
    : never
  : never

/** Whether the `name` of an error is a finite union of string literals, with no member of infinitely many strings. */
type HasLiteralName<E extends Error> = [InfiniteName<E["name"]>] extends [never] ? true : false

/**
 * Members of a name union that stand for infinitely many strings.
 *
 * A record of a literal requires its property, so an empty object does not satisfy it, unlike a record of a plain `string` or of a template such as `` `Http${number}Error` ``.
 * The check distributes over the members, since a record of a union with a literal requires that property even if another member is infinite.
 */
type InfiniteName<Name extends string> = Name extends unknown
  ? {} extends Record<Name, unknown>
    ? Name
    : never
  : never
