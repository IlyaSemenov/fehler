---
"fehler": patch
---

Fix a missing type error for an error created without data when its message function has a required parameter that accepts `undefined`, such as `(reason: string | undefined) => ...`.
