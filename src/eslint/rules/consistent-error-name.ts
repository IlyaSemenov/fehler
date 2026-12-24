import type { Rule, Scope } from "eslint"
import type { CallExpression, Class, Expression, Identifier, ImportSpecifier, Super } from "estree"

/** Lint rule that reports an error name passed to `defineError` or `defineBrandedError` that differs from the name of the class extending it. */
export const consistentErrorName = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Require the error name passed to `defineError` or `defineBrandedError` to match the class name.",
      url: "https://github.com/IlyaSemenov/fehler#linting",
    },
    // A suggestion rather than an autofix, since the replacement changes the runtime `error.name`: contributing/decisions/linting/suggestion-rather-than-autofix.md
    hasSuggestions: true,
    messages: {
      mismatch: 'Error name "{{name}}" differs from class name "{{className}}".',
      useClassName: 'Rename the error to "{{className}}".',
    },
    // A tuple, since an inferred `never[]` would not be the `[]` of the public type.
    schema: [] as [],
  },
  create(context) {
    function checkClass(node: Class) {
      const { id, superClass } = node
      if (!id || superClass?.type !== "CallExpression") {
        return
      }
      const nameArgument = findNameArgument(superClass, context.sourceCode.getScope(superClass))
      if (
        nameArgument?.type !== "Literal" ||
        typeof nameArgument.value !== "string" ||
        nameArgument.value === id.name
      ) {
        return
      }
      const data = { name: nameArgument.value, className: id.name }
      // An identifier needs no escapes in a string literal, so the class name goes between the quotes of the original literal.
      const quote = context.sourceCode.getText(nameArgument).charAt(0)
      context.report({
        node: nameArgument,
        messageId: "mismatch",
        data,
        suggest: [
          {
            messageId: "useClassName",
            data,
            fix: fixer => fixer.replaceText(nameArgument, `${quote}${id.name}${quote}`),
          },
        ],
      })
    }

    return { ClassDeclaration: checkClass, ClassExpression: checkClass }
  },
} satisfies Rule.RuleModule

/** Argument with the error name in a call of `defineError` or `defineBrandedError`, also when the call is passed to `brandErrorClass`, or `undefined` for another call. */
function findNameArgument(
  { callee, arguments: args }: CallExpression,
  scope: Scope.Scope,
): CallExpression["arguments"][number] | undefined {
  if (isFehlerExport(callee, "defineError", scope)) {
    return args[0]
  }
  if (isFehlerExport(callee, "defineBrandedError", scope)) {
    return args[1]
  }
  return args[0]?.type === "CallExpression" && isFehlerExport(callee, "brandErrorClass", scope)
    ? findNameArgument(args[0], scope)
    : undefined
}

/** Whether a callee is the export of fehler with the given name, imported by name, possibly renamed, or read from a namespace import. */
function isFehlerExport(
  callee: Expression | Super,
  exportName: string,
  scope: Scope.Scope,
): boolean {
  if (callee.type === "Identifier") {
    const specifier = findImportSpecifier(scope, callee)
    return specifier?.type === "ImportSpecifier" && getExportName(specifier.imported) === exportName
  }
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.property.type === "Identifier" &&
    callee.property.name === exportName &&
    callee.object.type === "Identifier"
  ) {
    return findImportSpecifier(scope, callee.object)?.type === "ImportNamespaceSpecifier"
  }
  return false
}

/** Import specifier of fehler that declares the variable an identifier refers to, or `undefined` when the variable is not imported from fehler. */
function findImportSpecifier(scope: Scope.Scope, identifier: Identifier) {
  const definition = findReference(scope, identifier)?.resolved?.defs[0]
  return definition?.type === "ImportBinding" && definition.parent.source.value === "fehler"
    ? definition.node
    : undefined
}

/**
 * Reference of an identifier, looked up in a scope that contains it and in the scopes around it.
 *
 * The scope manager has resolved the reference by the rules of the language: for example, a type does not shadow a value.
 * The lookup goes outward because the scope of a node may be inside the scope of its reference, such as the class scope of an `extends` clause.
 */
function findReference(scope: Scope.Scope, identifier: Identifier): Scope.Reference | undefined {
  for (let current: Scope.Scope | null = scope; current; current = current.upper) {
    const reference = current.references.find(reference => reference.identifier === identifier)
    if (reference) {
      return reference
    }
  }
  return undefined
}

/**
 * Name of an export in an import specifier.
 *
 * The name is an identifier or a string, as in `import { "defineError" as define }`.
 */
function getExportName(name: ImportSpecifier["imported"]): unknown {
  return name.type === "Identifier" ? name.name : name.value
}
