# The name on the instance

The constructor sets `name` as an own property of the error that is not enumerable, as the name of a native error is.

The alternatives:

- The name on the prototype of the defined class, where native error classes keep it, would be set once rather than for each error.
  But Bun starts the stack of an instance of a subclass of that class with `Error`, rather than with the name, while Node starts it with the name in both cases.
- An assignment `this.name = name` would be shorter.
  But the name would be enumerable, so object spreads and some loggers would list it as data.
