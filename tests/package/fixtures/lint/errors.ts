// ESLint parses this file as JavaScript without a TypeScript parser.

import { defineError } from "fehler"
import * as fehler from "fehler"

export class UserNotFoundError extends defineError("UserNotFoundError") {}

export class UserBlockedError extends fehler.defineError("BlockedError") {}
