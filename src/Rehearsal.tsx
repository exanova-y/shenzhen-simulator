// The loading screen under a pretend load, for its own page (/load).
import { useEffect } from 'react'
import { DefaultLoadingManager } from 'three'
import { Loader } from './Loader.tsx'

// Names of the street's real assets, so the caption reads as it does on a real load.
const ASSETS = [
  'models/banyan.glb',
  'models/camphor.glb',
  'models/orchid.glb',
  'models/palm.glb',
  'models/orange.glb',
  'models/bougainvillea.glb',
  'models/hair/parted.glb',
  'models/hair/tousled.glb',
  'models/hair/ponytail.glb',
  'models/hair/long.glb',
  'models/hair/bob.glb',
  'textures/glass.svg',
  'textures/grass.svg',
  'textures/water.svg',
  'textures/ripples.svg',
  'textures/flowers.svg',
  'textures/leather.jpg',
  'textures/leather-normal.jpg',
]
const LONGEST = 900 // ms one asset may take
const PAUSE = 1800 // ms of the bare page between one run and the next
// ms from the first asset starting to the Loader gone: the last burst, the longest asset, then
// the Loader's 600 ms settle and 500 ms fade.
const RUN = 1600 + 6 * 90 + 200 + LONGEST + 600 + 500

/**
 * Feeds three's DefaultLoadingManager, which the Loader reads through drei's useProgress, a
 * pretend load: the assets start in two bursts, as a model and then its textures do, and each
 * ends after a random while. The Loader itself is the real one, unchanged.
 */
function pretend(): () => void {
  const timers: number[] = []
  const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms))
  ASSETS.forEach((name, i) => {
    const start = i < 11 ? i * 120 : 1600 + (i - 11) * 90
    later(start, () => DefaultLoadingManager.itemStart(name))
    later(start + 200 + Math.random() * LONGEST, () => DefaultLoadingManager.itemEnd(name))
  })
  return () => timers.forEach((timer) => clearTimeout(timer))
}

/**
 * The Loader under a pretend load, again and again. Each run is a fresh page: three's loading
 * manager never resets its counts, so a second run in the same page would start part-filled.
 */
export function Rehearsal() {
  useEffect(() => {
    const stop = pretend()
    // Long enough for the pretend load, the Loader's settle and fade, and the pause.
    const timer = window.setTimeout(() => location.reload(), RUN + PAUSE)
    return () => {
      stop()
      clearTimeout(timer)
    }
  }, [])
  return <Loader />
}
