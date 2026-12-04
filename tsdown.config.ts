import { defineConfig } from "tsdown"

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  // The runtime requirement of README.md; without `engines.node`, tsdown would not lower newer syntax.
  target: "es2022",
  dts: true,
  exports: true,
  publint: true,
  attw: {
    profile: "esm-only",
  },
})
