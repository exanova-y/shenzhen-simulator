import { useSyncExternalStore } from 'react'
import './agenda.css'
import { useSalience } from './useSalience.ts'
import { agenda } from './street/agenda.ts'

/** The current objective, top centre, until the walker has done it (street/agenda.ts); hidden while another prompt has the floor. */
export function Agenda() {
  const prompt = useSyncExternalStore(agenda.subscribe, () => agenda.prompt)
  const shown = useSalience('objective', !!prompt)
  if (!prompt || !shown) return null
  return (
    <output className="agenda" aria-live="polite">
      {prompt.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </output>
  )
}
