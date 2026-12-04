# A literal `name` as the discriminant

An error of a defined class has the native `name` property with the literal type of the name passed to `defineError`, such as `"UserNotFoundError"`.
The literal type discriminates the errors of a union, both for TypeScript, which tells two classes of the same shape apart, and for `matchError` and `switch (error.name)`.

The alternatives:

- A `_tag` property of its own, as `errore` and Effect use, would discriminate even errors whose `name` someone reassigns.
  But the error would carry two names: `errore` sets both from one argument, so loggers that read `name` still see it, but nothing keeps them equal afterwards, and the second property adds nothing that `name` does not hold.
