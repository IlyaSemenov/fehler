# The lint plugin as a subpath of the package

The lint plugin ships in the `fehler` package as the `fehler/eslint` entry point, built by the same tsdown configuration as the main entry.
The main entry does not import it, and the plugin has no runtime dependencies, so a project that does not lint with it neither loads it nor installs a linter.

```js
import fehler from "fehler/eslint"
```

The alternatives:

- A package of its own, such as `eslint-plugin-fehler`, would follow the naming of ESLint plugins and keep the plugin out of the package that every user installs.
  But it would need releases of its own, and its version could drift from the version of fehler whose `defineError` it checks.
- An optional peer dependency on ESLint, as many plugins declare, would let the declarations of the plugin use the types of ESLint.
  But the declarations would fail to type-check in a project without ESLint, such as one that lints with Oxlint, unless it skips the check of libraries, so the plugin declares types of its own, only as precise as linter configurations need.
