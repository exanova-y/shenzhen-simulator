import { useSyncExternalStore } from 'react'
import './reticle.css'
import { perch } from './scene/lotusPerch.ts'
import { useSalience } from './useSalience.ts'

/** “Sit in the lotus E” within reach of a giant lotus, and how to stand up once sat (lotusPerch.ts). */
export function LotusPrompt() {
  const near = useSyncExternalStore(perch.subscribe, () => perch.near)
  const seat = useSyncExternalStore(perch.subscribe, () => perch.seat)
  const shown = useSalience('perch', near !== null)
  if (!shown) return null
  return (
    <div className="reticle">
      <span className="remark">
        {seat ? 'Stand up' : 'Sit in the lotus'} <kbd>E</kbd>
      </span>
    </div>
  )
}
