# Supported versions

How to change the supported versions of TypeScript and of the runtimes.

- State the minimum TypeScript version for consumers in the install section of [README.md](../README.md), and keep it in `devDependencies` as `typescript-5`, renamed after its major version: the package test type-checks its consumer with it and with the pinned `typescript`.
- State the minimum versions of the runtimes in the install section of [README.md](../README.md), and keep the `target` of `tsdown.config.ts` and the library of the consumer of the package test at the ECMAScript version that all of them support.
  Do not test the minimum versions of the runtimes: CI runs the versions of `mise.toml`.
