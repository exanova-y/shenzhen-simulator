// Publishes the current working tree to https://adiabatic.garden/walk/. Run with `pnpm deploy:garden`,
// or `pnpm deploy:garden --dry-run` to build and copy into the garden without committing or pushing.
//
// The garden (../garden) is an 11ty site on Cloudflare Pages that builds every push to its
// `main`; its `walk/` folder is this app's built output, passed through as is. So deploying is:
// build with the /walk/ base, replace garden/walk with dist, commit that folder alone, push.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = fileURLToPath(new URL('..', import.meta.url))
const GARDEN = join(HERE, '..', 'garden')
// The garden folder, and so the URL path, to publish into: `--slot=walkv2` serves a second copy at
// /walkv2/ beside /walk/. Each slot needs its own passthrough line in the garden's .eleventy.js.
const SLOT = process.argv.find((arg) => arg.startsWith('--slot='))?.slice(7) || 'walk'
const TARGET = join(GARDEN, SLOT)
const DIST = join(HERE, 'dist')
const BRANCH = 'main' // the garden's production branch
// Cloudflare Pages refuses any single file over 25 MiB.
const FILE_LIMIT = 25 * 1024 * 1024
const dry = process.argv.includes('--dry-run')
// Left out of the published copy: the store-speaker music is commercial recordings whose rights
// are unchecked (public/sounds/SOURCES.md). Without it the store speakers are silent online.
const WITHHELD = ['sounds/music']
// Where the deployed site streams that music from instead: the R2 bucket's public address
// (an r2.dev subdomain or a custom domain, never the private S3 API endpoint), the tracks at
// its root under their local names. It must allow GET from https://adiabatic.garden (CORS).
// Empty leaves the store speakers silent online.
const MUSIC_BASE = 'https://pub-457fe92e534e4b099a78f1a86b4f3f40.r2.dev'

const run = (command: string, args: string[], cwd = HERE) =>
  execFileSync(command, args, { cwd, stdio: 'inherit' })
const read = (command: string, args: string[], cwd = HERE) =>
  execFileSync(command, args, { cwd, encoding: 'utf8' }).trim()

function fail(message: string): never {
  console.error(`deploy: ${message}`)
  process.exit(1)
}

/** Every file under `dir`, recursively. */
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? files(path) : [path]
  })
}

// The garden must be on main with nothing else in flight, so the commit holds walk/ alone.
if (!existsSync(join(GARDEN, '.git'))) fail(`no garden repository at ${GARDEN}`)
const branch = read('git', ['branch', '--show-current'], GARDEN)
if (branch !== BRANCH) fail(`garden is on ${branch}, not ${BRANCH}`)
const pending = read('git', ['status', '--porcelain'], GARDEN)
  .split('\n')
  // Untracked files never enter the commit, which names the slot folder alone.
  .filter((line) => line && !line.startsWith('??') && !line.slice(3).startsWith(`${SLOT}/`))
if (pending.length) fail(`garden has other uncommitted changes:\n${pending.join('\n')}`)

// The vite build alone, as the garden's README describes: `tsc -b` would also gate on the
// tests, which other work in progress can leave failing without touching what ships.
execFileSync('pnpm', ['exec', 'vite', 'build', `--base=/${SLOT}/`], {
  cwd: HERE,
  stdio: 'inherit',
  env: MUSIC_BASE ? { ...process.env, VITE_MUSIC_BASE: `${MUSIC_BASE}/` } : process.env,
})
const heavy = files(DIST).filter((path) => statSync(path).size > FILE_LIMIT)
if (heavy.length) fail(`over Cloudflare Pages' 25 MiB limit:\n${heavy.join('\n')}`)

rmSync(TARGET, { recursive: true, force: true })
cpSync(DIST, TARGET, { recursive: true })
for (const path of WITHHELD) rmSync(join(TARGET, path), { recursive: true, force: true })
run('git', ['add', '--all', SLOT], GARDEN)
if (!read('git', ['status', '--porcelain', SLOT], GARDEN)) {
  console.log(`deploy: ${SLOT}/ is unchanged; nothing to publish`)
  process.exit(0)
}
// --no-pager: otherwise git opens the stat in less and the deploy waits on a keypress.
run('git', ['--no-pager', 'diff', '--cached', '--stat', '--', SLOT], GARDEN)

if (dry) {
  console.log(`deploy: dry run; ${SLOT}/ is staged in the garden but not committed or pushed`)
  process.exit(0)
}
// Name the source state, marked when it includes uncommitted work.
const commit = read('git', ['rev-parse', '--short', 'HEAD'])
const dirty = read('git', ['status', '--porcelain']) ? ' + uncommitted changes' : ''
run(
  'git',
  ['commit', '-m', `${SLOT}: publish walking-street ${commit}${dirty}`, '--', SLOT],
  GARDEN,
)
run('git', ['push', 'origin', BRANCH], GARDEN)
console.log(`deploy: pushed; adiabatic.garden/${SLOT}/ updates about a minute after Pages builds`)
