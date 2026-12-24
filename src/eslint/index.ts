// The lint plugin, exposed as `fehler/eslint`.
// The package works without a linter: the main entry does not import the plugin, and the plugin imports linters only as types that its declarations do not reference: contributing/decisions/linting/plugin-entry-point.md

export { plugin as default, type LintPlugin, type LintRule } from "./plugin"
