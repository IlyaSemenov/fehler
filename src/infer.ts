/**
 * Errors of a union of values and errors, such as the result of a function that returns errors as values.
 *
 * It tells errors by their type, so it also takes a value of an object type with the `name` and `message` strings of an `Error` for an error.
 */
export type InferError<T> = Extract<T, Error>

/**
 * Values of a union of values and errors, without the errors.
 *
 * It tells errors by their type, so it also drops a value of an object type with the `name` and `message` strings of an `Error`.
 */
export type InferValue<T> = Exclude<T, Error>
