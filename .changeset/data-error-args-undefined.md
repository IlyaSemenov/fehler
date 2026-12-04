---
"fehler": patch
---

Fix a type error for `undefined` options in the constructor arguments of a class with a message function, such as `ConstructorParameters<typeof UserNotFoundError>`, under `exactOptionalPropertyTypes`.
