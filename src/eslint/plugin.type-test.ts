import { expectTypeOf, test } from "bun:test"

import type { TSESLint } from "@typescript-eslint/utils"
import type { ESLint } from "eslint"
import { defineConfig } from "eslint/config"

import { plugin } from "./plugin"

test("is an ESLint plugin", () => {
  expectTypeOf(plugin).toExtend<ESLint.Plugin>()
  defineConfig({
    plugins: { fehler: plugin },
    rules: { "fehler/consistent-error-name": "error", "fehler/no-discarded-error": "error" },
  })
})

test("is a plugin of a typescript-eslint configuration", () => {
  expectTypeOf(plugin).toExtend<TSESLint.FlatConfig.Plugin>()
  expectTypeOf({ plugins: { fehler: plugin } }).toExtend<TSESLint.FlatConfig.Config>()
})
