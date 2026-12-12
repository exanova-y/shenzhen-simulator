import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useSalience } from './useSalience.ts'
import { physical } from './scene/keyboard.ts'
import { custody, TEARDOWN } from './street/jensenAwareness.ts'
import { fits } from './street/hand.ts'
import { Teardown } from './street/teardown.ts'

const KEY = 'KeyE'
const clock = () => performance.now() / 1000

/**
 * A stolen phone, taken apart. With a screw set and room for the parts, hold E and a green bar fills over 30 s, as a block breaks in
 * Minecraft. Let go and it starts again. When it fills, the phone becomes parts.
 */
export function Dismantle() {
  const { holdings, canDismantle } = useSyncExternalStore(
    custody.subscribe,
    () => custody.situation,
  )
  const ready = canDismantle && fits(holdings.stock, TEARDOWN)
  const teardown = useMemo(() => new Teardown(), [])
  const [progress, setProgress] = useState(0)
  // Mid-hold the bar outranks news; idle, news outranks it.
  const shown = useSalience(progress > 0 ? 'teardown' : 'sale', ready)

  useEffect(() => {
    if (!ready) return
    let frame = 0
    const tick = () => {
      const done = teardown.progress(clock())
      setProgress(done)
      if (done >= 1) {
        teardown.release()
        setProgress(0)
        custody.dismantle()
      } else if (teardown.held) frame = requestAnimationFrame(tick)
    }
    // Capture phase, ahead of WalkControls: held E here is not a grab for a zipline cable.
    const down = (event: KeyboardEvent) => {
      if (physical(event) !== KEY || event.metaKey || event.ctrlKey) return
      event.stopImmediatePropagation()
      if (teardown.held) return
      teardown.hold(clock())
      frame = requestAnimationFrame(tick)
    }
    const up = (event: KeyboardEvent) => {
      if (physical(event) !== KEY) return
      teardown.release()
      setProgress(0)
    }
    // A key released while the window is unfocused never sends keyup.
    const blur = () => {
      teardown.release()
      setProgress(0)
    }
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up, true)
    window.addEventListener('blur', blur)
    return () => {
      cancelAnimationFrame(frame)
      teardown.release()
      window.removeEventListener('keydown', down, true)
      window.removeEventListener('keyup', up, true)
      window.removeEventListener('blur', blur)
    }
  }, [ready, teardown])

  if (!shown || !ready) return null
  return (
    <div className="teardown">
      <kbd>hold E</kbd>
      <div className="bar" role="progressbar" aria-valuenow={Math.round(progress * 100)}>
        <div style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  )
}
