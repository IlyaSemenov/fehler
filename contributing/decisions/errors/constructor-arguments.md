# Constructor arguments chosen by the definition

The definition decides the constructor arguments: a class without data, whose message is a string, [computed](computed-message.md), or left out, takes a message and `ErrorOptions`, as `new Error(message, options)` does, or the options alone, and a class with a message function of the data takes the data first, then the options.

```ts
// A class without data
new UserBlockedError("User is blocked until tomorrow.", { cause })

// A class without data that has a default message
new UserBlockedError({ cause })

// A class with data
new EmailTakenError(email, { message: "Email is taken by a deleted account.", cause })
```

A class without data takes a message first, just as a class defined with `(message: string) => message` does.
Changing the definition from one to the other, such as to format all the messages of a class in one place, keeps the calls `new E(message)` and `new E(message, { cause })`.

Whether `defineError` takes a function directly decides the positions of the data and the options, so data of any shape, such as a string or `{ message: string }`, is never taken for the message or the options.
Only a class without data tells a message from the options: a string or `undefined` as its first argument is the message.

The alternatives:

- The message in the options alone, as `new UserBlockedError({ message })`, gives the message one place for every class, and a call shows that it passes a message rather than data without the definition.
  A class that gains a message function of a string, such as ``(reason: string) => `Login failed: ${reason}` ``, then fails to compile at each call that passes a message, while with a message first each such call keeps compiling and passes the message as the data of a new message.
  The types catch it only for data that differs from the options: data such as `{ message: string }` keeps those calls compiling too.
  But a class without data would take a message unlike `new Error`, and in a longer call than a class whose message function returns its data.
- Taking the message first only in a class without a default message would give fewer forms of the call.
  But adding a default message to a class would break the calls that pass their own.
- A constructor of the subclass that takes the message first, as `constructor(message: string, options?: ErrorOptions)`, lets each class choose its form.
  But every such class would repeat a constructor that only passes its arguments on.
  A class still defines a constructor of its own to build the message from other arguments, such as from the cause.
- One shape for every class, such as `(data?, options?)`, would not change when a class gains data.
  But a class without data would take a cause alone only as `new UserBlockedError(undefined, { cause })`.
- The options mixed into the data, as `errore` does with `new NotFoundError({ id, cause })`, would take one object.
  But `cause` and `message` would be reserved names of the data, and data that is not an object could not take options.
