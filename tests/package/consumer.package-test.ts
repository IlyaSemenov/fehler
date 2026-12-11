// Checks the packed package as a consumer project installs it; the `test:package` script builds it first.

import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const root = join(import.meta.dir, "../..")

let consumer: string

/**
 * Runs a command in `cwd` and returns its standard output, throwing with its output on failure.
 *
 * `timeout` limits a command that can hang, in milliseconds: `spawnSync` blocks the event loop, so the timeout of the calling test cannot stop it.
 */
function run(cmd: string[], cwd: string, timeout = 60_000): string {
  const result = Bun.spawnSync({ cmd, cwd, timeout })
  if (result.exitCode !== 0) {
    const outcome = result.exitedDueToTimeout ? "timed out" : "failed"
    throw new Error(`${cmd.join(" ")} ${outcome}:\n${result.stdout}${result.stderr}`)
  }
  return result.stdout.toString()
}

beforeAll(async () => {
  consumer = await mkdtemp(join(tmpdir(), "fehler-consumer-"))
  // `changeset publish` publishes with npm; without `--ignore-scripts`, npm runs `prepare`, which installs Git hooks.
  const [{ filename }] = JSON.parse(
    run(["npm", "pack", "--json", "--ignore-scripts", "--pack-destination", consumer], root),
  ) as [{ filename: string }]
  const target = join(consumer, "node_modules/fehler")
  await mkdir(target, { recursive: true })
  run(["tar", "-xzf", join(consumer, filename), "-C", target, "--strip-components=1"], consumer)
  await cp(join(import.meta.dir, "fixtures"), consumer, { recursive: true })
  await writeFile(join(consumer, "package.json"), JSON.stringify({ type: "module" }))
  await writeFile(
    join(consumer, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        module: "nodenext",
        target: "es2022",
        // The oldest library that the package needs, for `ErrorOptions` and the `cause` of an error, with the DOM for `console` and `URL` of the fixtures instead of the types of Node.js, which the declarations of the package must not need.
        lib: ["es2022", "dom"],
        strict: true,
        exactOptionalPropertyTypes: true,
        skipLibCheck: false,
        declaration: true,
        emitDeclarationOnly: true,
        // The consumer imports its modules by their file names, as Node.js requires.
        allowImportingTsExtensions: true,
        outDir: "declarations",
        types: [],
      },
      include: ["*.ts"],
    }),
  )
  await writeFile(
    join(consumer, "tsconfig.declarations.json"),
    JSON.stringify({
      extends: "./tsconfig.json",
      compilerOptions: { noEmit: true, emitDeclarationOnly: false },
      include: ["declarations/**/*.d.ts", "declaration-consumer/*.ts"],
      // TypeScript excludes `outDir` by default.
      exclude: [],
    }),
  )
}, 60_000)

afterAll(async () => {
  await rm(consumer, { recursive: true, force: true })
})

describe.each([
  ["pinned", [join(root, "node_modules/.bin/tsc")]],
  // The minimum version that consumers need, as the install section of README.md states.
  ["minimum", ["node", Bun.resolveSync("typescript-5/lib/tsc.js", import.meta.dir)]],
])("TypeScript %s", (_, tsc) => {
  test("reports type errors, emits declarations of modules that export error classes, functions that return errors, and the lint plugin, and type-checks their consumer", async () => {
    // Declarations of another version must not pass for the ones of this version.
    await rm(join(consumer, "declarations"), { recursive: true, force: true })
    run([...tsc, "-p", "tsconfig.json"], consumer)
    run([...tsc, "-p", "tsconfig.declarations.json"], consumer)
  }, 60_000)
})

describe.each(["node", "bun"])("%s", runtime => {
  test("defines, returns, matches, and finds errors through the package", () => {
    expect(JSON.parse(run([runtime, "main.ts"], consumer)) as unknown).toEqual({
      responses: ["alice@example.com", { status: 403 }, { status: 404, id: 3 }],
      invalidUrl: ["Invalid URL not a url.", true],
      cause: 3,
      abort: ["AbortError", 20],
      string: "UserBlockedError: User is blocked.",
      stack: "ForbiddenError: Access denied.",
      status: 403,
      retry: "Attempt 1 failed.",
    })
  })
})

describe("lint plugin", () => {
  const message = 'Error name "BlockedError" differs from class name "UserBlockedError".'

  /**
   * Runs a linter in the lint fixtures of the consumer and returns its standard output.
   *
   * The linter comes from the dependencies of fehler, since the consumer installs neither linter.
   */
  function lint(linter: "eslint" | "oxlint", args: string[]): string {
    return run([join(root, "node_modules/.bin", linter), ...args], join(consumer, "lint"))
  }

  /**
   * Runs Oxlint with the configuration of the fixtures.
   *
   * The configuration has a name that Oxlint does not discover, so that linting this repository does not load the plugin.
   */
  function runOxlint(args: string[]): string {
    return lint("oxlint", ["-c", "oxlintrc.json", ...args])
  }

  test("reports a mismatched error name in ESLint", () => {
    const output = lint("eslint", ["--format", "json", "errors.ts"])
    const [result] = JSON.parse(output) as [{ messages: unknown[] }]
    expect(result.messages).toEqual([
      expect.objectContaining({
        ruleId: "fehler/consistent-error-name",
        message,
        line: 8,
        column: 58,
        suggestions: [expect.objectContaining({ desc: 'Rename the error to "UserBlockedError".' })],
      }),
    ])
  })

  test("reports a mismatched error name in Oxlint, also beside a local type named defineError", () => {
    const output = runOxlint(["--format", "json", "errors.ts", "types.ts"])
    const { diagnostics } = JSON.parse(output) as {
      diagnostics: { filename: string; code: string; message: string; labels: { span: object }[] }[]
    }
    // Oxlint lints files in parallel, so the order of their diagnostics varies.
    expect(diagnostics.toSorted((a, b) => a.filename.localeCompare(b.filename))).toEqual(
      ["errors.ts", "types.ts"].map(filename =>
        expect.objectContaining({
          filename,
          code: "fehler(consistent-error-name)",
          message,
          labels: [
            expect.objectContaining({ span: expect.objectContaining({ line: 8, column: 58 }) }),
          ],
        }),
      ),
    )
  })

  test("replaces the error name with the class name by the suggestion in Oxlint", async () => {
    const fixtures = join(consumer, "lint")
    await cp(join(fixtures, "errors.ts"), join(fixtures, "suggested.ts"))
    runOxlint(["--fix-suggestions", "suggested.ts"])
    expect(await readFile(join(fixtures, "suggested.ts"), "utf8")).toContain(
      'class UserBlockedError extends fehler.defineError("UserBlockedError") {}',
    )
  })

  test("fails when no-discarded-error is enabled in Oxlint", () => {
    // The format that Oxlint chooses in GitHub Actions omits the message.
    const args = ["-c", "oxlintrc.no-discarded-error.json", "--format", "default", "errors.ts"]
    expect(() => lint("oxlint", args)).toThrow("`fehler/no-discarded-error` needs type information")
  })
})
