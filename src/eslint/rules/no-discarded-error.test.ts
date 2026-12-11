import { describe, expect, it } from "bun:test"

import { Linter, RuleTester } from "eslint"

import { typedParser } from "../testing"

import { noDiscardedError } from "./no-discarded-error"

/** Declarations that the code of every case starts with. */
const declarations = `
import { defineError } from "./define-error"
import { ignoreError, ignoreErrorOfType } from "./ignore-error"
import { throwIfError } from "./throw-if-error"

class NotFoundError extends defineError("NotFoundError", (id: number) => \`No \${id}.\`) {}
class BlockedError extends defineError("BlockedError", "Blocked.") {}

declare function updateUser(id: number): Promise<undefined | NotFoundError>
declare function blockUser(id: number): Promise<undefined | NotFoundError | BlockedError>
declare function renameUser(id: number): undefined | NotFoundError
declare function checkUser(id: number): NotFoundError[]
declare function saveUser(id: number): Promise<{ id: number }>
declare function showError(error: Error): void
declare function readValue(): Promise<unknown>
type Json = string | Json[]
declare function readJson(): Json
declare function onClick(handler?: () => void): void
declare global {
  namespace JSX {
    interface IntrinsicElements {
      button: { onClick?: () => void }
    }
  }
}
declare function measure(operation: () => unknown): void
declare function save(): Promise<undefined | NotFoundError>
declare const service: { save?: typeof save }
declare const ids: number[]
declare const enabled: boolean
declare const api: { updateUser?: typeof updateUser }
declare const errors: NotFoundError[]
declare const untyped: any
`

const valid = [
  { name: "result assigned to a variable", code: "const result = await updateUser(1)" },
  { name: "result assigned to an existing variable", code: "let e; e = await updateUser(1)" },
  {
    name: "result checked in a condition",
    code: "if ((await updateUser(1)) instanceof Error) { }",
  },
  { name: "result passed to a function", code: "showError(renameUser(1)!)" },
  { name: "result returned", code: "async () => { return await updateUser(1) }" },
  { name: "result checked by a logical operator", code: "renameUser(1) && ids.sort()" },
  { name: "error thrown with throwIfError", code: "throwIfError(renameUser(1))" },
  {
    name: "error of a promise thrown with throwIfError",
    code: "await updateUser(1).then(throwIfError)",
  },
  {
    name: "only error of a promise ignored with ignoreErrorOfType",
    code: "await updateUser(1).then(ignoreErrorOfType(NotFoundError))",
  },
  {
    name: "every error of a promise ignored with ignoreError",
    code: "await blockUser(1).then(ignoreError)",
  },
  { name: "result without errors", code: "await saveUser(1)" },
  { name: "result of any", code: "await untyped()" },
  { name: "result of a recursive type", code: "readJson()" },
  { name: "result returned to a function that can use it", code: "measure(() => renameUser(1))" },
  {
    name: "result returned from a function without a context",
    code: "const f = () => renameUser(1)",
  },
  { name: "function passed by its name outside JSX", code: "onClick(save)" },
  {
    name: "function passed by its name whose results are used",
    code: "const results = ids.map(renameUser)",
  },
  {
    name: "error assigned in a callback",
    code: "let last; errors.forEach(error => (last = error))",
  },
  {
    name: "result returned from a function inside a callback",
    code: "onClick(() => { const f = () => { return renameUser(1) } })",
  },
  {
    name: "result of a callback discarded with void",
    code: "onClick(() => void updateUser(1))",
  },
  { name: "result discarded with void", code: "void renameUser(1)" },
  { name: "promise discarded with void", code: "void updateUser(1)" },
  { name: "awaited result discarded with void", code: "void (await updateUser(1))" },
  {
    name: "built-in function that returns its argument",
    code: "Object.assign(errors[0]!, { id: 1 })",
  },
  { name: "built-in method that returns an element", code: "errors.pop()" },
  { name: "built-in method that returns an array", code: "errors.splice(0)" },
]

const invalid = [
  { name: "awaited result", code: "await updateUser(1)" },
  { name: "result of a synchronous function", code: "renameUser(1)" },
  { name: "promise without await", code: "updateUser(1)" },
  { name: "several errors", code: "await blockUser(1)", errors: "NotFoundError | BlockedError" },
  { name: "native error", code: "(() => new TypeError())()", errors: "TypeError" },
  { name: "awaited variable", code: "const promise = updateUser(1); await promise", column: 32 },
  { name: "optional call", code: "await api.updateUser?.(1)" },
  { name: "optional call without await", code: "api.updateUser?.(1)" },
  {
    name: "right operand of a logical operator",
    code: "enabled && (await updateUser(1))",
    column: 13,
  },
  { name: "branch of a conditional", code: "enabled ? renameUser(1) : undefined", column: 11 },
  {
    name: "other branch of a conditional",
    code: "enabled ? undefined : renameUser(1)",
    column: 23,
  },
  { name: "expression before a comma", code: "renameUser(1), showError", column: 1 },
  {
    name: "statement of a nested function",
    code: "ids.forEach(id => { renameUser(id) })",
    column: 21,
  },
  {
    name: "concise callback whose result is ignored",
    code: "ids.forEach(id => renameUser(id))",
    column: 19,
  },
  {
    name: "concise asynchronous callback whose result is ignored",
    code: "onClick(async () => await updateUser(1))",
    column: 21,
  },
  {
    name: "concise callback whose promise is ignored",
    code: "onClick(() => updateUser(1))",
    column: 15,
  },
  {
    name: "result returned from a callback whose result is ignored",
    code: "onClick(() => { if (enabled) return updateUser(1) })",
    column: 37,
  },
  {
    name: "callback of a JSX attribute",
    code: "const element = <button onClick={() => updateUser(1)} />",
    column: 40,
  },
  {
    name: "function in a JSX attribute",
    code: "const element = <button onClick={save} />",
    column: 34,
  },
  {
    name: "optional function in a JSX attribute",
    code: "const element = <button onClick={service.save} />",
    column: 34,
  },
  { name: "array of errors", code: "checkUser(1)" },
  { name: "Promise.all of an array", code: "await Promise.all(ids.map(id => updateUser(id)))" },
  {
    name: "Promise.all of a tuple",
    code: "await Promise.all([saveUser(1), blockUser(1)])",
    errors: "NotFoundError | BlockedError",
  },
  {
    name: "Promise.all of an unknown value and an error",
    code: "await Promise.all([readValue(), updateUser(1)])",
  },
  {
    name: "error that ignoreErrorOfType keeps",
    code: "await blockUser(1).then(ignoreErrorOfType(NotFoundError))",
    errors: "BlockedError",
  },
  { name: "promise chain that keeps the error", code: "await updateUser(1).finally(() => {})" },
  {
    name: "promise chain that returns an error",
    code: "await saveUser(1).catch(() => new NotFoundError(1))",
  },
]

RuleTester.describe = describe
RuleTester.it = it

new RuleTester({ languageOptions: { parser: typedParser } }).run(
  "no-discarded-error",
  noDiscardedError,
  {
    valid: valid.map(test => ({ ...test, code: declarations + test.code })),
    invalid: invalid.map(({ name, code, errors = "NotFoundError", column = 1 }) => ({
      name,
      code: declarations + code,
      errors: [
        {
          message: `An error returned here would be lost: ${errors}. Check each result, or pass each one to \`throwIfError\`.`,
          line: declarations.split("\n").length,
          column,
        },
      ],
    })),
  },
)

it("throws without type information", () => {
  const config: Linter.Config = {
    plugins: { fehler: { rules: { "no-discarded-error": noDiscardedError } } },
    rules: { "fehler/no-discarded-error": "error" },
  }
  expect(() => new Linter().verify("", config)).toThrow("needs type information")
})
