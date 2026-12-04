---
"fehler": patch
---

Fix a type error when a library that takes `abstract new (...args: never[]) => Error` gets a class defined without a message function.
