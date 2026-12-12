import { useSyncExternalStore } from 'react'
import type { Graph } from './shaderGraph.ts'
import { TUNING } from './tuning.ts'
import type { Tuning } from './tuning.ts'

/**
 * The line between the street and the pipeline page (/pipeline/), which shows
 * the optics panel and the shader graph in a window of their own. Both are on
 * the same origin, so a BroadcastChannel joins them: the page sends the panel's
 * values as they change, the street sends the graph of whatever is clicked.
 * Only plain data crosses: TUNING, and the graph already laid out (graphOf),
 * since live materials cannot be posted to another window.
 */
type Message =
  | { type: 'hello' }
  | { type: 'bye' }
  | { type: 'tuning'; tuning: Tuning }
  | { type: 'graph'; id: string; label: string; graph: Graph }

export type Shown = Extract<Message, { type: 'graph' }>

const NAME = 'walking-street-optics'
// ms. The page says hello this often; silent for three of these, it is taken to be closed.
const BEAT = 1000

const assign = (tuning: Tuning) => {
  for (const group of Object.keys(tuning) as (keyof Tuning)[]) {
    Object.assign(TUNING[group], tuning[group])
  }
}

// ---- The street's end ----

let channel: BroadcastChannel | null = null
let heard = 0
let linked = false
const listeners = new Set<() => void>()

function setLinked(next: boolean) {
  if (next === linked) return
  linked = next
  for (const listener of listeners) listener()
}

/** Starts listening for a pipeline page. Idempotent; the street calls it once v2 is on. */
export function listen() {
  if (channel) return
  channel = new BroadcastChannel(NAME)
  channel.onmessage = ({ data }: MessageEvent<Message>) => {
    if (data.type === 'hello') {
      // A page just opened: give it the values the street is drawing with.
      if (!linked) channel?.postMessage({ type: 'tuning', tuning: TUNING } satisfies Message)
      heard = performance.now()
      setLinked(true)
    } else if (data.type === 'bye') setLinked(false)
    else if (data.type === 'tuning') assign(data.tuning)
  }
  setInterval(() => {
    if (linked && performance.now() - heard > 3 * BEAT) setLinked(false)
  }, BEAT)
}

/** True while a pipeline page is open; the street then leaves its own panels closed. */
export function useLinked(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => linked,
  )
}

export const isLinked = () => linked

/** Sends a picked material's graph to the page. */
export function show(shown: Omit<Shown, 'type'>) {
  channel?.postMessage({ type: 'graph', ...shown } satisfies Message)
}

// ---- The page's end ----

/** Joins the street from the pipeline page. Returns the function that sends TUNING, and a hang-up. */
export function join(on: { graph: (shown: Shown) => void; tuning: () => void }) {
  const line = new BroadcastChannel(NAME)
  line.onmessage = ({ data }: MessageEvent<Message>) => {
    if (data.type === 'graph') on.graph(data)
    else if (data.type === 'tuning') {
      assign(data.tuning)
      on.tuning()
    }
  }
  const hello = () => line.postMessage({ type: 'hello' } satisfies Message)
  hello()
  const beat = setInterval(hello, BEAT)
  const bye = () => line.postMessage({ type: 'bye' } satisfies Message)
  window.addEventListener('pagehide', bye)
  return {
    send: () => line.postMessage({ type: 'tuning', tuning: TUNING } satisfies Message),
    close: () => {
      clearInterval(beat)
      window.removeEventListener('pagehide', bye)
      bye()
      line.close()
    },
  }
}
