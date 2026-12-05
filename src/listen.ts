import { useEffect, useState } from 'react'
import { game } from './gameController.ts'
import type { Announcement, Kind } from './gameState.ts'

type Of<K extends Kind> = Extract<Announcement, { kind: K }>

/**
 * The game's announcements of one kind, for a component: the latest one and
 * how many there have been since it mounted (a key that changes with each, to
 * replay an animation). With `lasting`, the news is forgotten after that many
 * ms, as a message that shows for a moment; a newer one starts the wait again.
 */
export function useListen<K extends Kind>(
  kind: K,
  lasting?: number,
): { news: Of<K> | null; nth: number } {
  const [heard, setHeard] = useState<{ news: Of<K> | null; nth: number }>({ news: null, nth: 0 })

  useEffect(() => game.on(kind, (news) => setHeard(({ nth }) => ({ news, nth: nth + 1 }))), [kind])

  useEffect(() => {
    if (lasting === undefined || heard.news === null) return
    const timer = setTimeout(() => setHeard(({ nth }) => ({ news: null, nth })), lasting)
    return () => clearTimeout(timer)
  }, [heard, lasting])

  return heard
}
