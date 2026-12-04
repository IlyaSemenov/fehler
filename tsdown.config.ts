import { defineConfig } from "tsdown"

export default defineConfig({
  entry: { index: "src/index.ts", eslint: "src/eslint/index.ts" },
  format: "esm",
  // The ECMAScript version of the oldest runtimes that README.md supports; without `engines.node`, tsdown would not lower newer syntax.
  target: "es2022",
  dts: true,
  exports: true,
  publint: true,
  attw: {
    profile: "esm-only",
  },
})
