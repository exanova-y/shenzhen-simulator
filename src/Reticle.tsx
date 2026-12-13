import { useEffect, useSyncExternalStore } from 'react'
import './reticle.css'
import { affordances } from './affordances.ts'
import { useSalience } from './useSalience.ts'
import { physical } from './scene/keyboard.ts'

/**
 * What can be done right now, under a crosshair at the centre of the screen.
 * The choices and their keys come from affordances.ts: one is taken with E;
 * several are numbered and taken with 1, 2… With nothing offered, E passes
 * through to the walk controls, which catch a zipline with it.
 */
export function Reticle() {
  const { choices, keys } = useSyncExternalStore(affordances.subscribe, affordances.offer)
  const shown = useSalience('choices', choices.length > 0)

  useEffect(() => {
    if (!shown) return
    // Capture phase, so this runs before WalkControls and can keep E from grabbing a cable too.
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey) return
      if (event.target instanceof HTMLInputElement) return
      const k = keys.indexOf(physical(event))
      if (k < 0) return
      event.stopImmediatePropagation()
      if (!choices[k].disabled) choices[k].act()
    }
    window.addEventListener('keydown', press, true)
    return () => window.removeEventListener('keydown', press, true)
  }, [choices, keys, shown])

  return (
    <>
      <div className={choices.length ? 'crosshair on' : 'crosshair'} aria-hidden="true" />
      <div className="reticle">
        {shown &&
          choices.map(({ label, act, disabled }, k) => (
            <button key={label} className="remark" onClick={act} disabled={disabled}>
              {label} <kbd>{keys[k].replace(/^(Key|Digit)/, '')}</kbd>
            </button>
          ))}
      </div>
    </>
  )
}
