/**
 * Unicode surrogate-safe truncation and slash-command history quoting utilities.
 *
 * Portions adapted from T3 Code (commit `2434b2bd`), MIT License:
 *   - `apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts` (line 581,
 *     UTF-16 surrogate boundary truncation)
 *   - `apps/server/src/orchestration-v2/ContextHandoffDelivery.ts` (line 16,
 *     slash-command detection and Word-Joiner quoting for historical context)
 *
 * Copyright (c) T3 Code contributors (MIT License).
 */

/** A first word with a second slash (e.g. `/Users/foo/bar`) is a path, not a slash command. */
const SLASH_COMMAND = /^\s*\/[^\s/]+(?:\s|$)/u

/**
 * Antigravity (`agy`) executes known slash commands found anywhere in a prompt,
 * so inserting a Unicode Word Joiner (`U+2060`) after `/` inside historical
 * context prevents replayed history text from triggering CLI commands.
 * NEVER apply this to the current user's active prompt.
 */
const QUOTED_SLASH_COMMAND = /(?<=^|\s)\/(?=[^\s/]+(?:\s|$))/gu

export function quoteSlashCommands(text: string): string {
  return text.replace(QUOTED_SLASH_COMMAND, '/\u2060')
}

export function isSlashCommandMessage(text: string): boolean {
  return SLASH_COMMAND.test(text)
}

/**
 * Truncate the head of `text` to at most `maxUnits` UTF-16 code units without
 * leaving a dangling high surrogate (`0xd800..0xdbff`) at the end.
 * Codex App Server rejects `turn/start` payloads containing lone surrogates.
 */
export function truncateHeadSafe(
  text: string,
  maxUnits: number,
  suffix = '…',
): string {
  if (maxUnits <= 0) return ''
  if (text.length <= maxUnits) return text
  let end = maxUnits
  const lastUnit = text.charCodeAt(end - 1)
  if (lastUnit >= 0xd800 && lastUnit <= 0xdbff) {
    end -= 1
  }
  return `${text.slice(0, Math.max(0, end))}${suffix}`
}

/**
 * Truncate the tail of `text` to at most `maxUnits` UTF-16 code units without
 * starting on a dangling low surrogate (`0xdc00..0xdfff`).
 */
export function truncateTailSafe(
  text: string,
  maxUnits: number,
  prefix = '…',
): string {
  if (maxUnits <= 0) return ''
  if (text.length <= maxUnits) return text
  let start = text.length - maxUnits
  const firstUnit = text.charCodeAt(start)
  if (firstUnit >= 0xdc00 && firstUnit <= 0xdfff) {
    start += 1
  }
  return start > 0 ? `${prefix}${text.slice(start)}` : text
}
