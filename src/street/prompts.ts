/**
 * What the game tells the player, kept in prompts.json so the words can be
 * edited without touching code. A {name} in a line is filled in from the
 * game's own numbers, so the text stays right if the stake or the rent changes.
 */
import text from './prompts.json' with { type: 'json' }

export const PROMPTS = text

/** `line` with each {name} replaced by `values[name]`; unknown names are left as written. */
export function fill(line: string, values: Record<string, string | number>): string {
  return line.replace(/\{([\w ]+)\}/g, (token, name: string) =>
    name in values ? String(values[name]) : token,
  )
}
