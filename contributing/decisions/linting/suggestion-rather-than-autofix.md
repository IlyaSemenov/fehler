# A suggestion rather than an autofix

`fehler/consistent-error-name` offers a suggestion that replaces the error name with the class name, which an editor applies on request, rather than an autofix, which `--fix` and fixes on save apply.

```ts
// Error name "BlockedError" differs from class name "UserBlockedError".
class UserBlockedError extends defineError("BlockedError") {}
```

The alternatives:

- An autofix would fix every mismatch without a click.
  But the replacement changes the runtime `error.name`, and code that matches the old name, such as a `switch` statement or a client of an API, stops working.
  For `defineBrandedError`, it also changes the brand, so a copy of a library with the old error name and one with the new error name do not recognize the errors of each other.
  Such a change must be a decision, not a side effect of formatting.
  The class name may also be the wrong one of the two, such as after a rename of the class alone.
- A suggestion that renames the class instead would keep the runtime name.
  But it could rename the uses of the class only in the same file, not in the other files that import it.
