// Code of both JavaScript and TypeScript, which ESLint parses without a TypeScript parser and Oxlint parses as TypeScript.

import { defineError } from "fehler"
import * as fehler from "fehler"

export class UserNotFoundError extends defineError("UserNotFoundError") {}

export class UserBlockedError extends fehler.defineError("BlockedError") {}
