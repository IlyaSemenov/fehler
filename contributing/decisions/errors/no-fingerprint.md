# No fingerprint

Errors of defined classes have no `fingerprint` property, which `errore` has for grouping in error trackers, such as Sentry.

The alternatives:

- A `fingerprint` of `[name]`, as `TaggedError` of `errore` has, would group errors by their class whatever their messages are.
  But it equals `[error.name]`, which an application can pass to its tracker, and trackers already group by the type of an exception and its stack, which a fingerprint of the name alone would merge across places.
- A `fingerprint` of the name and the message template, `[name, template]`, as `createTaggedError` of `errore` has, would also tell apart errors of one name with different templates.
  But a message function has no stable template string to add.
