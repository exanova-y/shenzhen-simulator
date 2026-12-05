import { useEffect, useSyncExternalStore } from 'react'
import './agenda.css'
import { game, restart } from './gameController.ts'
import { useSalience } from './useSalience.ts'
import { DAILY } from './street/burnRate.ts'
import { STAKE } from './street/jensenAwareness.ts'
import { fill, PROMPTS } from './street/prompts.ts'

const TEXT = PROMPTS['game over']
const NUMBERS = { stake: STAKE, daily: DAILY }

/**
 * Game over: out of cash, the city has priced the walker out. Covers the page
 * and offers a fresh start with the stake again; Enter does the same.
 */
export function Broke() {
  const broke = useSyncExternalStore(game.subscribe, () => game.phase === 'gameover')
  // Claimed so nothing else is drawn over or under the game over.
  useSalience('broke', broke)

  useEffect(() => {
    if (!broke) return
    // The pointer is let go so the button can be clicked.
    document.exitPointerLock?.()
    const press = (event: KeyboardEvent) => {
      if (event.code === 'Enter') restart()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [broke])

  if (!broke) return null
  return (
    <div className="broke" role="alertdialog" aria-labelledby="broke-title">
      <div>
        <h2 id="broke-title">{TEXT.title}</h2>
        <p>{fill(TEXT.body, NUMBERS)}</p>
        <button onClick={() => restart()} autoFocus>
          {fill(TEXT.restart, NUMBERS)} <kbd>Enter</kbd>
        </button>
      </div>
    </div>
  )
}
