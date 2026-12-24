import type { Rule } from "eslint"
import type { AwaitExpression, CallExpression, Expression, Function, Node } from "estree"
// The types of the minimum TypeScript version that the package supports, since the rule runs with the version of the user.
import type ts from "typescript-5"

// What the rule reports and accepts, and why it needs types: contributing/decisions/linting/discarded-error-rule.md
/** Lint rule that reports a call, an awaited value, or a callback whose result may be an error and is ignored. */
export const noDiscardedError = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow ignoring a result that may be an error.",
      url: "https://github.com/IlyaSemenov/fehler#linting",
    },
    hasSuggestions: false,
    messages: {
      discarded:
        "An error returned here would be lost: {{errors}}. Check each result, or pass each one to `throwIfError`.",
    },
    // A tuple, since an inferred `never[]` would not be the `[]` of the public type.
    schema: [] as [],
  },
  create(context) {
    const types = getTypeServices(context)

    /** Checks an expression whose result is discarded, or the parts of it that give the result. */
    function checkDiscarded(node: Expression) {
      switch (node.type) {
        case "ChainExpression":
          checkDiscarded(node.expression)
          break
        case "LogicalExpression":
          // The left operand is not discarded: the operator checks it.
          checkDiscarded(node.right)
          break
        case "ConditionalExpression":
          checkDiscarded(node.consequent)
          checkDiscarded(node.alternate)
          break
        case "SequenceExpression":
          node.expressions.forEach(checkDiscarded)
          break
        case "AwaitExpression":
        case "CallExpression":
          reportErrors(node, getResultErrors(node, types))
          break
        // `void` is left out, since it discards the result on purpose.
      }
    }

    function reportErrors(node: Node, errors: string[]) {
      if (errors.length > 0) {
        context.report({ node, messageId: "discarded", data: { errors: errors.join(" | ") } })
      }
    }

    return {
      ExpressionStatement(node) {
        checkDiscarded(node.expression)
      },
      // A function passed by its name is checked only in JSX, since a call may not run it, as in `emitter.off("save", save)`.
      JSXExpressionContainer({ expression }: { expression: Expression }) {
        if (
          (expression.type === "Identifier" || expression.type === "MemberExpression") &&
          isVoidCallback(expression, types)
        ) {
          reportErrors(expression, getFunctionErrors(expression, types))
        }
      },
      ReturnStatement(node) {
        const callback = context.sourceCode.getAncestors(node).findLast(isFunction)
        if (
          node.argument &&
          callback?.type === "ArrowFunctionExpression" &&
          isVoidCallback(callback, types)
        ) {
          checkDiscarded(node.argument)
        }
      },
      ArrowFunctionExpression(node) {
        if (node.body.type !== "BlockStatement" && isVoidCallback(node, types)) {
          checkDiscarded(node.body)
        }
      },
    }
  },
} satisfies Rule.RuleModule

/** Type information that typescript-eslint gives to rules. */
interface TypeServices {
  program: ts.Program
  esTreeNodeToTSNodeMap: { get(node: Node): ts.Node }
}

/**
 * Type information of the linted file.
 *
 * Throws when the linter provides none, so that the rule does not seem to find no problems.
 */
function getTypeServices(context: Rule.RuleContext): TypeServices {
  const services = context.sourceCode.parserServices as Partial<TypeServices> | undefined
  // The parser of typescript-eslint sets `program` to `null` when it is not configured to provide types.
  if (!services?.program || !services.esTreeNodeToTSNodeMap) {
    throw new Error(
      "The rule `fehler/no-discarded-error` needs type information: run it in ESLint with typescript-eslint and its `parserOptions.projectService`. Oxlint does not provide types to plugins.",
    )
  }
  return services as TypeServices
}

/** Names of the error types that the result of an expression may have, also when a promise resolves to them or an array contains them. */
function getResultErrors(
  node: AwaitExpression | CallExpression,
  { program, esTreeNodeToTSNodeMap }: TypeServices,
): string[] {
  const checker = program.getTypeChecker()
  const tsNode = esTreeNodeToTSNodeMap.get(node)
  const type = checker.getTypeAtLocation(tsNode)
  const errors = getErrorNames(type, checker)
  // Skipping synchronous built-in functions avoids reports of `Object.assign(error, data)` and `errors.pop()`, but misses `ids.map(id => renameUser(id))`.
  if (
    errors.length > 0 &&
    node.type === "CallExpression" &&
    getAwaitedType(type, checker) === type &&
    isBuiltInCall(tsNode as ts.CallExpression, program)
  ) {
    return []
  }
  return errors
}

/** Names of the error types that the function that an expression refers to may return, as {@link getResultErrors} finds them. */
function getFunctionErrors(
  node: Expression,
  { program, esTreeNodeToTSNodeMap }: TypeServices,
): string[] {
  const checker = program.getTypeChecker()
  const type = checker.getTypeAtLocation(esTreeNodeToTSNodeMap.get(node))
  return getCallSignatures(type, checker).flatMap(signature =>
    getErrorNames(signature.getReturnType(), checker),
  )
}

/** Call signatures of a function type, which may be optional. */
function getCallSignatures(type: ts.Type, checker: ts.TypeChecker): readonly ts.Signature[] {
  return checker.getNonNullableType(type).getCallSignatures()
}

/** Type checker with a method that the types of older TypeScript versions omit. */
type TypeChecker = ts.TypeChecker & { getAwaitedType(type: ts.Type): ts.Type | undefined }

/** Type that a promise of a type resolves to, or the type itself when it is not a promise. */
function getAwaitedType(type: ts.Type, checker: ts.TypeChecker): ts.Type {
  return (checker as TypeChecker).getAwaitedType(type) ?? type
}

/** Names of the error types in a type or in the type that its promise resolves to, without duplicates. */
function getErrorNames(type: ts.Type, checker: ts.TypeChecker): string[] {
  const errors = getErrorTypes(getAwaitedType(type, checker), checker)
  return [...new Set(errors.map(error => checker.typeToString(error)))]
}

/**
 * Error types in a type: the members of a union and the elements of an array or a tuple.
 *
 * It does not look into nested arrays, since a recursive type, such as of a JSON value, nests them without end.
 */
function getErrorTypes(type: ts.Type, checker: ts.TypeChecker): ts.Type[] {
  return getUnionMembers(type)
    .flatMap(member =>
      checker.isArrayType(member) || checker.isTupleType(member)
        ? // Each element of a tuple on its own, since `unknown` in a union of them would absorb the errors.
          checker.getTypeArguments(member as ts.TypeReference).flatMap(getUnionMembers)
        : [member],
    )
    .filter(member => isErrorType(member, checker))
}

/** Members of a union, or the type itself when it is not a union. */
function getUnionMembers(type: ts.Type): ts.Type[] {
  return type.isUnion() ? type.types : [type]
}

/** Whether a type has the properties of an `Error`, which the public TypeScript API of older versions cannot check by assignability. */
function isErrorType(type: ts.Type, checker: ts.TypeChecker): boolean {
  return ["name", "message", "stack"].every(name => checker.getPropertyOfType(type, name))
}

/** Whether a call is of a function that the TypeScript library declares, such as `Object.assign`. */
function isBuiltInCall(node: ts.CallExpression, program: ts.Program): boolean {
  const declaration = program.getTypeChecker().getResolvedSignature(node)?.declaration
  return !!declaration && program.isSourceFileDefaultLibrary(declaration.getSourceFile())
}

/** Whether a function is passed where a function that returns `void` is expected, such as to `forEach`, which ignores its result. */
function isVoidCallback(
  node: Expression,
  { program, esTreeNodeToTSNodeMap }: TypeServices,
): boolean {
  const checker = program.getTypeChecker()
  const type = checker.getContextualType(esTreeNodeToTSNodeMap.get(node) as ts.Expression)
  const signatures = type ? getCallSignatures(type, checker) : []
  return (
    signatures.length > 0 &&
    // By the printed type, since the numeric flags of types depend on the version of TypeScript.
    signatures.every(signature => checker.typeToString(signature.getReturnType()) === "void")
  )
}

/** Whether a node is a function of any kind. */
function isFunction(node: Node): node is Function {
  return (
    node.type === "ArrowFunctionExpression" ||
    node.type === "FunctionExpression" ||
    node.type === "FunctionDeclaration"
  )
}
