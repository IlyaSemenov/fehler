import { describe, it } from "bun:test"

import { RuleTester } from "eslint"

import { consistentErrorName } from "./consistent-error-name"

const valid = [
  {
    name: "matching name",
    code: 'import { defineError } from "fehler"\nclass UserNotFoundError extends defineError("UserNotFoundError") {}',
  },
  {
    name: "anonymous class",
    code: 'import { defineError } from "fehler"\nexport default class extends defineError("UserNotFoundError") {}',
  },
  {
    name: "anonymous class expression assigned to a variable",
    code: 'import { defineError } from "fehler"\nconst NotFoundError = class extends defineError("UserNotFoundError") {}',
  },
  {
    name: "non-literal name",
    code: 'import { defineError } from "fehler"\nconst name = "UserNotFoundError"\nclass NotFoundError extends defineError(name) {}',
  },
  {
    name: "template literal name",
    code: 'import { defineError } from "fehler"\nclass NotFoundError extends defineError(`UserNotFoundError`) {}',
  },
  {
    name: "defineError of another module",
    code: 'import { defineError } from "./errors"\nclass NotFoundError extends defineError("UserNotFoundError") {}',
  },
  {
    name: "local function named defineError",
    code: 'function defineError(name) { return class {} }\nclass NotFoundError extends defineError("UserNotFoundError") {}',
  },
  {
    name: "another export of fehler renamed to defineError",
    code: 'import { isError as defineError } from "fehler"\nclass NotFoundError extends defineError("UserNotFoundError") {}',
  },
  {
    name: "parameter shadowing the import",
    code: 'import { defineError } from "fehler"\nfunction create(defineError) {\n  return class NotFoundError extends defineError("UserNotFoundError") {}\n}',
  },
  {
    name: "block variable shadowing the namespace import",
    code: 'import * as fehler from "fehler"\n{\n  const fehler = { defineError: () => class {} }\n  class NotFoundError extends fehler.defineError("UserNotFoundError") {}\n}',
  },
  {
    name: "another member of the namespace import",
    code: 'import * as fehler from "fehler"\nclass NotFoundError extends fehler.isError("UserNotFoundError") {}',
  },
  {
    name: "computed member of the namespace import",
    code: 'import * as fehler from "fehler"\nconst key = "isError"\nclass NotFoundError extends fehler[key]("UserNotFoundError") {}',
  },
  {
    name: "default import of fehler",
    code: 'import defineError from "fehler"\nclass NotFoundError extends defineError("UserNotFoundError") {}',
  },
  {
    name: "matching name of defineBrandedError",
    code: 'import { defineBrandedError } from "fehler"\nclass NotFoundError extends defineBrandedError("my-lib", "NotFoundError") {}',
  },
  {
    name: "matching name of a branded class",
    code: 'import { brandErrorClass, defineError } from "fehler"\nclass NotFoundError extends brandErrorClass(defineError("NotFoundError"), "my-lib.NotFoundError") {}',
  },
  {
    name: "brand key of a class that defineError does not define",
    code: 'import { brandErrorClass } from "fehler"\nclass NotFoundError extends brandErrorClass(Error, "UserNotFoundError") {}',
  },
  {
    name: "defineError passed to a function of another module",
    code: 'import { defineError } from "fehler"\nimport { brandErrorClass } from "./errors"\nclass NotFoundError extends brandErrorClass(defineError("UserNotFoundError"), "my-lib.NotFoundError") {}',
  },
  {
    name: "class without a call in its extends clause",
    code: "class NotFoundError extends Error {}",
  },
]

// The cases of the invalid code report "UserNotFoundError" in a class named `NotFoundError`, with the suggestion of `output`.
const invalid = [
  {
    name: "named import",
    code: 'import { defineError } from "fehler"\nclass NotFoundError extends defineError("UserNotFoundError") {}',
    output:
      'import { defineError } from "fehler"\nclass NotFoundError extends defineError("NotFoundError") {}',
    line: 2,
    column: 41,
  },
  {
    name: "renamed named import",
    code: 'import { defineError as define } from "fehler"\nclass NotFoundError extends define("UserNotFoundError") {}',
    output:
      'import { defineError as define } from "fehler"\nclass NotFoundError extends define("NotFoundError") {}',
    line: 2,
    column: 36,
  },
  {
    name: "string-named import",
    code: 'import { "defineError" as define } from "fehler"\nclass NotFoundError extends define("UserNotFoundError") {}',
    output:
      'import { "defineError" as define } from "fehler"\nclass NotFoundError extends define("NotFoundError") {}',
    line: 2,
    column: 36,
  },
  {
    name: "namespace import",
    code: 'import * as fehler from "fehler"\nclass NotFoundError extends fehler.defineError("UserNotFoundError") {}',
    output:
      'import * as fehler from "fehler"\nclass NotFoundError extends fehler.defineError("NotFoundError") {}',
    line: 2,
    column: 48,
  },
  {
    name: "name after the package name in defineBrandedError",
    code: 'import { defineBrandedError } from "fehler"\nclass NotFoundError extends defineBrandedError("my-lib", "UserNotFoundError") {}',
    output:
      'import { defineBrandedError } from "fehler"\nclass NotFoundError extends defineBrandedError("my-lib", "NotFoundError") {}',
    line: 2,
    column: 58,
  },
  {
    name: "branded class",
    code: 'import { brandErrorClass, defineError } from "fehler"\nclass NotFoundError extends brandErrorClass(defineError("UserNotFoundError"), "my-lib.NotFoundError") {}',
    output:
      'import { brandErrorClass, defineError } from "fehler"\nclass NotFoundError extends brandErrorClass(defineError("NotFoundError"), "my-lib.NotFoundError") {}',
    line: 2,
    column: 57,
  },
  {
    name: "named class expression with a message, in single quotes",
    code: "import { defineError } from 'fehler'\nconst Errors = [class NotFoundError extends defineError('UserNotFoundError', 'Not found.') {}]",
    output:
      "import { defineError } from 'fehler'\nconst Errors = [class NotFoundError extends defineError('NotFoundError', 'Not found.') {}]",
    line: 2,
    column: 57,
  },
  {
    name: "named class expression inside a function",
    code: 'import { defineError } from "fehler"\nexport function create() {\n  return class NotFoundError extends defineError("UserNotFoundError") {}\n}',
    output:
      'import { defineError } from "fehler"\nexport function create() {\n  return class NotFoundError extends defineError("NotFoundError") {}\n}',
    line: 3,
    column: 50,
  },
  {
    name: "parameter default that does not see a variable of the function body",
    code: 'import { defineError } from "fehler"\nfunction create(Errors = [class NotFoundError extends defineError("UserNotFoundError") {}]) {\n  const defineError = () => class {}\n  return Errors\n}',
    output:
      'import { defineError } from "fehler"\nfunction create(Errors = [class NotFoundError extends defineError("NotFoundError") {}]) {\n  const defineError = () => class {}\n  return Errors\n}',
    line: 2,
    column: 67,
  },
]

RuleTester.describe = describe
RuleTester.it = it

new RuleTester().run("consistent-error-name", consistentErrorName, {
  valid,
  invalid: invalid.map(({ output, line, column, ...test }) => ({
    ...test,
    errors: [
      {
        message: 'Error name "UserNotFoundError" differs from class name "NotFoundError".',
        line,
        column,
        suggestions: [{ desc: 'Rename the error to "NotFoundError".', output }],
      },
    ],
  })),
})
