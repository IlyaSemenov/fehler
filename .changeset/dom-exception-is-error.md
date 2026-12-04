---
"fehler": patch
---

Fix `isError` and `findCause` not recognizing a `DOMException`, such as the reason of an aborted `AbortSignal`, in Bun.
