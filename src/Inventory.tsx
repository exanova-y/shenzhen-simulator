import { useEffect } from 'react'
import { useListen } from './listen.ts'
import { useSalience } from './useSalience.ts'
import { physical } from './scene/keyboard.ts'
import './inventory.css'
import { hand, SLOTS } from './street/hand.ts'

const SHOWN = 3000 // ms a sale's takings stay on the page
const DIGITS = Array.from({ length: SLOTS }, (_, i) => `Digit${i + 1}`)

const yuan = (n: number) => `¥${n.toLocaleString('en-US')}`

/**
 * The walker's pockets, with no on-screen bar: a sale's takings for a moment, low
 * and centred. 1–8 or the wheel still pick the slot in hand
 * (hand.ts), though nothing on screen shows it. Stealing, dealing and taking apart are offered at the crosshair (Reticle.tsx).
 */
export function Pockets() {
  // Each sale announced shows its takings, then lets them go.
  const sale = useListen('sold', SHOWN).news
  const shown = useSalience('sale', sale !== null)

  // Bubble phase: the crosshair's numbered choices (Reticle.tsx) take 1–4 first while offered.
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.target instanceof HTMLInputElement) return
      const k = DIGITS.indexOf(physical(event))
      if (k >= 0) hand.select(k)
    }
    const wheel = (event: WheelEvent) => {
      if (event.deltaY !== 0) hand.select(hand.slot + Math.sign(event.deltaY))
    }
    window.addEventListener('keydown', press)
    window.addEventListener('wheel', wheel, { passive: true })
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('wheel', wheel)
    }
  }, [])

  return (
    <div className="pockets">
      {shown && sale && (
        <output className="answer" aria-live="polite">
          Sold, no questions asked <strong>+{yuan(sale.yuan)}</strong>
        </output>
      )}
    </div>
  )
}
