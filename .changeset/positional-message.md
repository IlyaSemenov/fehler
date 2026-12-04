---
"fehler": minor
---

A class defined without a message function also takes the message as the first constructor argument, as `new Error(message, { cause })` does.
