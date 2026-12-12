import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

/**
 * Lets the developer panel save the v2 optics to
 * src/rendering/rendering.json: POST /__rendering with the values as JSON.
 * Dev server only (`apply: 'serve'`); a production build has no route.
 */
const FILE = resolve('src/rendering/rendering.json')
const ROUTE = '/__rendering'
const LIMIT = 131_072 // bytes; the file, with its "//" notes, is some tens of kB

type Ledger = Record<string, Record<string, unknown>>

/** Same groups, keys and value types as the file holds now: nothing else is written. */
function conforms(next: unknown, current: Ledger): next is Ledger {
  if (typeof next !== 'object' || next === null) return false
  const body = next as Ledger
  const same = (a: object, b: object) =>
    Object.keys(a).sort().join() === Object.keys(b).sort().join()
  if (!same(body, current)) return false
  return Object.entries(current).every(
    ([group, fields]) =>
      typeof body[group] === 'object' &&
      body[group] !== null &&
      same(body[group], fields) &&
      Object.entries(fields).every(([key, value]) => {
        const v = body[group][key]
        return typeof v === typeof value && (typeof v !== 'number' || Number.isFinite(v))
      }),
  )
}

export function ledger(): Plugin {
  // The text this plugin last wrote: its own write must not reload the page
  // under the panel, but an edit made by hand in the file should.
  let written = ''
  return {
    name: 'rendering-ledger',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(ROUTE, (request, response) => {
        if (request.method !== 'POST') {
          response.statusCode = 405
          return response.end()
        }
        let body = ''
        request.on('data', (chunk: Buffer) => {
          body += chunk
          if (body.length > LIMIT) request.destroy()
        })
        request.on('end', async () => {
          try {
            const current = JSON.parse(await readFile(FILE, 'utf8')) as Ledger
            const next: unknown = JSON.parse(body)
            if (!conforms(next, current)) throw new Error('shape')
            written = `${JSON.stringify(next, null, 2)}\n`
            await writeFile(FILE, written)
            response.statusCode = 204
          } catch {
            response.statusCode = 400
          }
          response.end()
        })
      })
    },
    async hotUpdate({ file, read }) {
      if (file === FILE && (await read()) === written) return []
    },
  }
}
