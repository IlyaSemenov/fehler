import fehler from "fehler/eslint"

export default [
  {
    files: ["**/*.ts"],
    plugins: { fehler },
    // A warning keeps the exit code of the linter zero.
    rules: { "fehler/consistent-error-name": "warn" },
  },
]
