import { version } from "../../package.json"

import { consistentErrorName } from "./rules/consistent-error-name"
import { noDiscardedError } from "./rules/no-discarded-error"

/** Lint plugin of fehler for ESLint and Oxlint; its rules are prefixed with `fehler/` under its name. */
export interface LintPlugin {
  /** Name and version of the plugin, which linters use to identify it. */
  meta: { name: string; version: string }
  /** Rules of the plugin by their names without the prefix. */
  rules: { "consistent-error-name": LintRule; "no-discarded-error": LintRule }
}

/** Lint rule in the format of ESLint rules that Oxlint also accepts. */
export interface LintRule {
  /** Type, documentation, messages, and options of the rule. */
  meta: {
    type: "problem" | "suggestion" | "layout"
    docs: { description: string; url: string }
    hasSuggestions: boolean
    messages: Record<string, string>
    schema: []
  }
  // The context and the visitor stay untyped, so that the declarations do not depend on the types of a linter and every linter's context fits.
  /** Creates the AST visitor of the rule from the rule context that the linter passes. */
  create(context: unknown): {}
}

/** Lint plugin of fehler, to register in the ESLint or Oxlint configuration under the name `fehler`. */
export const plugin: LintPlugin = {
  meta: { name: "fehler", version },
  rules: { "consistent-error-name": consistentErrorName, "no-discarded-error": noDiscardedError },
}
