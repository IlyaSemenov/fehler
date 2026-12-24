// Checks the packed package as a consumer project installs it; the `test:package` script builds it first.

import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { join } from "node:path"

import { type Consumer, createConsumer } from "npm-consumer"

let consumer: Consumer

beforeAll(async () => {
  consumer = await createConsumer({
    fixtures: join(import.meta.dirname, "fixtures"),
    copies: ["library-copy"],
  })
}, 60_000)

afterAll(() => consumer?.dispose())

// Check the pinned TypeScript version and the minimum version stated in the install section of README.md.
test.each(["typescript", "typescript-5"])(
  "reports type errors, emits declarations of the consumer, and type-checks their use with %s",
  compiler =>
    consumer.checkDeclarations({
      compiler,
      // The oldest library that the package needs, for `ErrorOptions` and the `cause` of an error, with the DOM for `console` and `URL` of the fixtures.
      compilerOptions: { target: "es2022", lib: ["es2022", "dom"] },
    }),
  60_000,
)

test.each(["node", "bun"])(
  "defines, returns, matches, and finds errors on %s",
  async runtime => {
    const { stdout } = await consumer.run(runtime, ["main.ts"])
    expect(JSON.parse(stdout) as unknown).toEqual({
      responses: ["alice@example.com", { status: 403 }, { status: 404, id: 3 }],
      invalidUrl: ["Invalid URL not a url.", true],
      cause: 3,
      abort: ["AbortError", 20],
      string: "UserBlockedError: User is blocked.",
      stack: "ForbiddenError: Access denied.",
      status: 403,
      retry: "Attempt 1 failed.",
      copy: true,
    })
  },
  60_000,
)

describe("lint plugin", () => {
  const message = 'Error name "BlockedError" differs from class name "UserBlockedError".'

  /**
   * Runs a linter in the lint fixtures of the consumer and returns its report.
   *
   * The linter comes from the repository rather than from the dependencies of the consumer: the declarations of the plugin must not need a linter.
   */
  async function lint(linter: "eslint" | "oxlint", args: string[]): Promise<unknown> {
    const command = join(import.meta.dirname, "../../node_modules/.bin", linter)
    const { stdout } = await consumer.run(command, ["--format", "json", ...args], { cwd: "lint" })
    return JSON.parse(stdout)
  }

  test("reports a mismatched error name in ESLint", async () => {
    expect(await lint("eslint", ["errors.ts"])).toMatchObject([
      { messages: [{ ruleId: "fehler/consistent-error-name", message }] },
    ])
  }, 60_000)

  test("reports a mismatched error name in Oxlint", async () => {
    // Oxlint does not discover a configuration with this name, so that linting this repository does not load the plugin.
    expect(await lint("oxlint", ["-c", "oxlintrc.json", "types.ts"])).toMatchObject({
      diagnostics: [{ code: "fehler(consistent-error-name)", message }],
    })
  }, 60_000)
})
