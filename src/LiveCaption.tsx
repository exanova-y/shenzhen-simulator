import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import './liveCaption.css'
import { audience, GESTURES, saying } from './street/guzeyAudience.ts'
import { phrasing } from './street/timeline.ts'
import { CHROMA } from './chroma/gamut.ts'

const LINGER = 1500 // ms the last sentence stays after the take ends
// Share of the screen the words cover: nearly all of it. Courier is 0.6 em wide a letter, and a
// line is 1.05 em tall, so a sentence of n letters at size s covers about 0.63 n s².
const COVER = 0.7
const TILT = 6 // degrees either way each sentence is thrown at

// The scream bubble behind the words: a jagged burst of this many points, the long one aimed down
// at the walker, in a 100 × 100 box stretched over the screen.
const SPIKES = 26
const BURST = (() => {
  let seed = 7
  const jitter = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 6
  return Array.from({ length: SPIKES * 2 }, (_, k) => {
    const angle = (k / (SPIKES * 2)) * Math.PI * 2 + Math.PI / 2
    const tail = k === 0
    const radius = tail ? 50 : k % 2 ? 40 + jitter() : 46 + jitter()
    return `${(50 + radius * Math.cos(angle)).toFixed(1)},${(50 + radius * Math.sin(angle)).toFixed(1)}`
  }).join(' ')
})()

/** The font size, in px, at which `text` all but fills the screen. */
function fill(text: string): number {
  const area = window.innerWidth * window.innerHeight * COVER
  return Math.min(Math.sqrt(area / (0.63 * text.length)), window.innerHeight * 0.6)
}

/**
 * What the walker is saying to Alexey, along the bottom of the screen as the
 * take plays: one whole sentence at a time, the next replacing it when the
 * voice reaches it. Sentence times are spread by length over the take's
 * recorded length (diction.json), so the caption ends with the voice.
 */
export function LiveCaption() {
  const speech = useSyncExternalStore(audience.subscribe, () => audience.speech)
  const [shown, setShown] = useState<string | null>(null)
  // The railgun's order is heard, not shown: the beam is the picture.
  const unshown = speech?.text === GESTURES.railgun.speech
  const frame = useRef(0)

  useEffect(() => {
    if (!speech || unshown) return
    const seconds = saying(speech.text)
    const phrases = phrasing(speech.text, seconds)
    // Keep the original transcript for timing and the recorded take.
    phrases[0].text = phrases[0].text.replace(/^Alexey, /, '')
    const begun = performance.now()
    const tick = () => {
      const elapsed = (performance.now() - begun) / 1000
      if (elapsed * 1000 > seconds * 1000 + LINGER) return setShown(null)
      const k = phrases.filter(({ start }) => start <= elapsed).length - 1
      setShown(phrases[Math.max(0, k)].text)
      frame.current = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame.current)
  }, [speech, unshown])

  if (!shown || unshown) return null
  // Each sentence gets its own angle, the same for as long as it is up.
  const tilt = (((shown.length * 7919) % 200) / 100 - 1) * TILT
  return (
    <p className="live-caption" aria-live="off">
      <svg className="live-scream" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <polygon
          points={BURST}
          fill={CHROMA.bubble.paper}
          stroke={CHROMA.bubble.outline}
          strokeWidth={0.8}
          strokeLinejoin="miter"
        />
      </svg>
      <span
        key={shown}
        style={{ fontSize: fill(shown), rotate: `${tilt}deg`, color: CHROMA.bubble.caption }}
      >
        {shown}
      </span>
    </p>
  )
}
