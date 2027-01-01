---
"fehler": minor
---

`defineError` and `defineBrandedError` take a default message that is computed for each error, such as a translation: `defineError("UserBlockedError", { message: () => t("User is blocked.") })`.
