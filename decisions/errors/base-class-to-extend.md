# A base class to extend

`defineError` returns a class that the application extends with a class of its own:

```ts
// Chosen
export class UserNotFoundError extends defineError(
  "UserNotFoundError",
  (id: number) => `User ${id} not found.`,
) {}

// Alternative: a class assigned to a constant
export const UserNotFoundError = defineError(
  "UserNotFoundError",
  (id: number) => `User ${id} not found.`,
)
export type UserNotFoundError = InstanceType<typeof UserNotFoundError>
```

A class declaration is a value and a type of one name, and its body takes members of the class, such as an HTTP status.

The alternatives:

- A constant would be enough for code that only constructs and checks errors, without an empty class body.
  But naming the type of its errors needs an alias of its own, and members cannot be added.
- The name could come from the class itself, such as from `new.target.name`, and not be repeated as a string.
  But a minifier renames classes, so the name of an error would change between builds, and its literal type could not be inferred from the class.
