import { mock } from "bun:test"
import { join } from "node:path"

import type { Linter } from "eslint"
import ts from "typescript-5"

// typescript-eslint does not run with the pinned TypeScript, which lacks the compiler API that it needs.
mock.module("typescript", () => ({ ...ts, default: ts }))

const { parseForESLint } = await import("@typescript-eslint/parser")

const compilerOptions: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.Preserve,
  strict: true,
  types: [],
}

const host = ts.createCompilerHost(compilerOptions)

/** Source files that the programs share, to parse the TypeScript library only once. */
const sourceFiles = new Map<string, ts.SourceFile | undefined>()

/** ESLint parser that provides the types of a TypeScript module, which can import the sources of fehler as if it were in `src/`. */
export const typedParser: Linter.Parser = {
  parseForESLint(code, options: object) {
    const filePath = join(import.meta.dir, "../linted.tsx")
    const program = ts.createProgram([filePath], compilerOptions, {
      ...host,
      getSourceFile(fileName, languageVersion) {
        if (fileName === filePath) {
          return ts.createSourceFile(fileName, code, languageVersion, true)
        }
        if (!sourceFiles.has(fileName)) {
          sourceFiles.set(fileName, host.getSourceFile(fileName, languageVersion))
        }
        return sourceFiles.get(fileName)
      },
    })
    // The types of the nodes and of the programs differ between typescript-eslint, ESLint, and the versions of TypeScript.
    return parseForESLint(code, {
      ...options,
      filePath,
      programs: [program as never],
    }) as unknown as Linter.ESLintParseResult
  },
}
