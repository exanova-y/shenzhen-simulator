import { useSyncExternalStore } from 'react'
import './musicSource.css'
import { onAir } from './acoustics/onair.ts'

/**
 * The song the nearest store speaker is playing, as TikTok credits a clip's
 * sound: its title and artist, from the file's own tags.
 */
export function Credit() {
  const now = useSyncExternalStore(onAir.subscribe, () => onAir.track)
  if (!now) return null
  return (
    <output className="credit hud-caption" aria-live="polite">
      ♪ {now.title} · {now.artist}
    </output>
  )
}
