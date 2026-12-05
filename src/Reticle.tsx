import { useEffect, useMemo, useSyncExternalStore } from 'react'
import './reticle.css'
import { Dismantle } from './Teardown.tsx'
import { useSalience } from './useSalience.ts'
import { physical } from './scene/keyboard.ts'
import { custody } from './street/jensenAwareness.ts'
import { fits, hand } from './street/hand.ts'
import { REMARK, retort } from './street/retort.ts'
import type { Stock } from './street/economics.ts'

type Choice = { label: string; act: () => void; disabled?: boolean }
const FULL = ' (pockets full)'

const DIGITS = ['Digit1', 'Digit2', 'Digit3', 'Digit4']

/**
 * What can be done right now, under a crosshair at the centre of the screen.
 * One choice is taken with E; when there are several (a phone user can be told
 * off or robbed, a counter may buy and sell) they are numbered and taken with
 * 1, 2… Someone under the crosshair comes before the shop window behind them.
 * With nothing offered and a phone in hand (hand.ts), it can be taken apart (Dismantle),
 * and E otherwise passes through to the walk controls, which catch a zipline with it.
 */
export function Reticle() {
  const candidate = useSyncExternalStore(retort.subscribe, () => retort.candidate)
  const remarkable = useSyncExternalStore(retort.subscribe, () => retort.remarkable)
  const situation = useSyncExternalStore(custody.subscribe, () => custody.situation)
  const { canSteal, deals, holdings } = situation
  useSyncExternalStore(hand.subscribe, () => hand.slot) // redraw when another slot is picked
  const aimed = candidate !== null || canSteal || deals.length > 0

  const choices = useMemo<Choice[]>(() => {
    // A theft that would need a ninth slot is shown, but greyed: sell something first.
    const take = (label: string, change: Partial<Stock>, act: () => void): Choice =>
      fits(holdings.stock, change) ? { label, act } : { label: label + FULL, act, disabled: true }
    if (candidate !== null)
      return [
        ...(remarkable ? [{ label: `“${REMARK}”`, act: () => void retort.speak() }] : []),
        take('Steal their phone', { phone: 1 }, () => void retort.snatch()),
      ]
    if (canSteal) return [take('Steal Jensen’s GPU', { gpu: 1 }, () => void custody.steal())]
    return deals.map((deal) => {
      const why = !deal.affordable
        ? ' (not enough cash)'
        : fits(holdings.stock, deal.change)
          ? ''
          : FULL
      return { label: deal.label + why, act: () => void custody.strike(deal), disabled: !!why }
    })
  }, [candidate, remarkable, canSteal, deals, holdings.stock])
  // The teardown is for the phone in the walker's own hand, not one under the crosshair.
  const holdingPhone = hand.holding(holdings.stock) === 'phone'

  // Only the game over outranks these; behind it, the keys do nothing either.
  const shown = useSalience('choices', choices.length > 0)

  const keys = useMemo(
    () => (choices.length === 1 ? ['KeyE'] : DIGITS.slice(0, choices.length)),
    [choices],
  )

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
      <div className={aimed ? 'crosshair on' : 'crosshair'} aria-hidden="true" />
      <div className="reticle">
        {shown &&
          choices.map(({ label, act, disabled }, k) => (
            <button key={label} className="remark" onClick={act} disabled={disabled}>
              {label} <kbd>{keys[k].replace(/^(Key|Digit)/, '')}</kbd>
            </button>
          ))}
        {!choices.length && !aimed && holdingPhone && <Dismantle />}
      </div>
    </>
  )
}
