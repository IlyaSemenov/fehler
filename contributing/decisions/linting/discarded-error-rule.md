# A lint rule for discarded errors that needs type information

`fehler/no-discarded-error` reports a call or an awaited value whose type includes an error and whose result is ignored.
It reads the types that typescript-eslint provides, so it works in ESLint, but not in Oxlint, which gives JS plugins no types.

```ts
declare function changeEmail(userId: number, email: string): Promise<undefined | EmailTakenError>

await changeEmail(userId, email) // An error returned here would be lost: EmailTakenError.
showSuccess("Email changed.")
```

The alternatives:

- No rule, only a warning in the user documentation, would treat both linters alike and keep the plugin free of the TypeScript API.
  But nothing else reports the loss: TypeScript accepts an ignored result, and an exception in the same place would have failed the caller.
- A rule without types, which works in both linters, could follow a call to a function that the same file declares with a return type.
  But it would miss the errors of imported functions.
- Finding no problems without type information would let one configuration serve both linters.
  But it would look like a check that passed, so the rule throws instead, as the rules of typescript-eslint do.

## An explicit `void`

The rule accepts a result discarded with `void`, as in `void recordVisit(page)`: it is visible in the code, as the discards that `no-floating-promises` of typescript-eslint accepts.

The alternatives:

- Reporting `void` before a promise would catch authors who only mean not to wait: unlike a rejection, which still surfaces as an unhandled one, a returned error disappears.
  But the rule would then contradict `no-floating-promises`, which suggests `void`, and reject the explicit way to say that the result does not matter.
- Suggesting `void` in the message of the rule would show how to silence it.
  But it is rarely the right fix, so the message suggests to check the result or to throw the error.

## Callbacks

The rule also reports an error that a callback returns where a function that returns `void` is expected.
It checks arrow functions, as in `ids.forEach(id => renameUser(id))`, and, only in JSX, functions passed by their names, as in `<button onClick={save} />`.

The alternatives:

- Leaving callbacks to `strict-void-return` of typescript-eslint, which Oxlint runs too, would keep the rule simpler.
  But that rule also reports values that are safe to ignore, as in `ids.forEach(id => output.push(id))`, so a project may not adopt it.
- Checking functions passed by their names everywhere would find the error that `ids.forEach(renameUser)` loses.
  But it would also report `emitter.off("save", save)`, which does not call the function.

## Errors that built-in functions return

The rule ignores a call of a function that the TypeScript library declares, such as `Object.assign(error, { status })` or `errors.pop()`, unless it returns a promise, as `Promise.all` does: these calls change an error or an array of errors and lose none.

Reporting built-in functions too would be simpler and would find the errors that `ids.map(id => renameUser(id))` loses, but would also report `Object.assign` and `pop` above.
