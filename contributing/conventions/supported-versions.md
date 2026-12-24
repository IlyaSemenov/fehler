# Supported versions

- State the minimum TypeScript version for consumers in the install section of [README.md](../../README.md), and keep it in `devDependencies` as `typescript-5`, renamed after its major version: the package test type-checks its consumer with it and with the pinned `typescript`.
  The lint rules that need type information take the types of the compiler API from it, and their tests run typescript-eslint with it, since the pinned `typescript` lacks the compiler API that typescript-eslint needs.
- State the minimum versions of the runtimes in the install section of [README.md](../../README.md), and keep the `target` of `tsdown.config.ts` and the library of the consumer of the package test at the ECMAScript version that all of them support.
- Use only the APIs that all supported runtimes have, or check that the runtime has a newer one before calling it, as `isError` does with `Error.isError`: the `target` lowers newer syntax but not newer APIs.
- Test on the versions of `mise.toml`, and on the minimum version of a runtime only what a cheap extra step of the test workflow can run there.
