import type { ErrorClass } from "./error-class"

/**
 * Returns a base class that extends the given error class and makes `instanceof` recognize the errors of every copy of the class that extends it.
 *
 * Use it in a library whose users check its errors with `instanceof`: an application and its dependencies may load separate copies of the library, and each copy has classes of its own.
 *
 * ```ts
 * class RetryError extends brandErrorClass(Error, "my-queue.RetryError") {}
 * ```
 *
 * For a class of `defineError`, use {@link defineBrandedError}, which takes the names of the package and of the error instead of the key.
 *
 * The key identifies the class across the copies, so include the name of the package in it, and do not change it between versions.
 * Extend the result of each call with one class, and do not create errors of the result itself: that class would recognize them, and the errors of another class that extends the same result, as its own.
 *
 * `instanceof` of a subclass of the branded class recognizes only the errors of its own copy, unless the subclass is branded too.
 */
export function brandErrorClass<Base extends ErrorClass>(base: Base, key: string): Base {
  // One process can load several versions of fehler, so even a major version must set the same brand and recognize it: an own property with the value `true` and the key as it is in `Symbol.for`: contributing/decisions/errors/brands-of-library-errors.md
  const brand = Symbol.for(key)

  const BrandedError = class extends (base as unknown as new (...args: unknown[]) => Error) {
    constructor(...args: unknown[]) {
      super(...args)
      // Not enumerable, so that it does not show among the fields of the error.
      Object.defineProperty(this, brand, { value: true })
    }

    // Not a type predicate, so that TypeScript narrows as for an ordinary class, also by a class taken from a union or an array.
    static override [Symbol.hasInstance](value: unknown): boolean {
      // The ordinary check comes first, so that the brand only adds errors: `Subclass.prototype instanceof RetryError` stays true, though the prototype has no brand.
      if (Function.prototype[Symbol.hasInstance].call(this, value)) {
        return true
      }
      // The brand stands for the class that extends the returned one; a subclass of that class inherits this method, but must not recognize every error with the brand.
      if (this !== BrandedError && Object.getPrototypeOf(this) !== BrandedError) {
        return false
      }
      // An own property, since a proxy whose `get` trap answers any property would pass for an error of every branded class.
      return typeof value === "object" && value !== null && Object.hasOwn(value, brand)
    }
  }
  return BrandedError as unknown as Base
}
