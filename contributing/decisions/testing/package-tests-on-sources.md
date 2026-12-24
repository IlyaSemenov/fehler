# Package tests on the sources

The tests in `tests/` import the package by its name, `fehler`, and `paths` of `tests/tsconfig.json` resolves the name to `src/`, both for Bun and for the type check:

```json
{
  "compilerOptions": {
    "paths": {
      "fehler": ["../src"]
    }
  }
}
```

So the tests see only what `src/index.ts` exports and run without a build.
The package test, `tests/package/consumer.package-test.ts`, which the `test:package` script runs after the build, checks the packed package instead: a consumer project that installs it emits the declarations of its error classes and of the functions that return them, type-checks them with the pinned and the minimum TypeScript, and runs on Node.js and Bun.
publint and attw of the build check `package.json` and the resolution of the declarations.

The alternatives:

- All tests of `tests/` on the built package through its real `exports` would check the consumer view without a test of its own.
  But they would need a fresh build before every run, and without one Bun resolves the name to a stale `dist`.
