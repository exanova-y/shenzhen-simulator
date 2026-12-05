import './help.css'
import { marked } from 'marked'
import help from './help.md?raw'
import { CLIMB, FINE, RATE, SNATCH, THEFT } from './street/irresponsibilityScore.ts'
import { ANSWERS } from './street/retort.ts'

type Mode = 'Walk' | 'Overview'

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
// What a remark can cost: its answers' awards lower the score, so their negatives are score.
const remark = Object.values(ANSWERS).map((answer) => -answer.points)

/** The scores help.md may name, read from the rules so an edit to them shows here at once. */
const SCORES: Record<string, string> = {
  climb: signed(CLIMB),
  bump: signed(FINE),
  theft: signed(THEFT),
  snatch: signed(SNATCH),
  remark: `${signed(Math.min(...remark))} to ${signed(Math.max(...remark))}`,
  minute: String(Math.round(RATE * 60)),
}

/**
 * help.md split by top-level heading, scores filled in, rendered once. "# Overview" is the
 * overview's text; every other top-level section is the walk's, its heading shown, except
 * a bare "# Walk", which only marks where the walk's text starts.
 */
function sections(source: string): Record<Mode, string> {
  const filled = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\{(\w+)\}/g, (token, name: string) => SCORES[name] ?? token)
  const markdown: Record<Mode, string> = { Walk: '', Overview: '' }
  const [preamble, ...parts] = filled.split(/^# /m)
  // Text above the first heading is the walk's too: help.md need not start with one.
  markdown.Walk += preamble
  for (const part of parts) {
    const newline = part.indexOf('\n')
    const heading = part.slice(0, newline).trim()
    const body = part.slice(newline + 1)
    if (heading === 'Overview') markdown.Overview += body
    else markdown.Walk += heading === 'Walk' ? body : `# ${heading}\n${body}`
  }
  return {
    Walk: marked.parse(markdown.Walk, { async: false }),
    Overview: marked.parse(markdown.Overview, { async: false }),
  }
}

const HTML = sections(help)

/** The written part of the help panel, from help.md, for the view the walker is in. */
export function Help({ walk }: { walk: boolean }) {
  // help.md is our own file, bundled at build time; nothing typed by a visitor reaches it.
  return (
    <section
      className="help"
      dangerouslySetInnerHTML={{ __html: HTML[walk ? 'Walk' : 'Overview'] }}
    />
  )
}
