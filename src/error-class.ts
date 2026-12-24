/** Any error class, including an abstract one, regardless of its constructor parameters. */
export type ErrorClass = abstract new (...args: never) => Error
