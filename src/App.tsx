import { useEffect, useState } from 'react'
import type { Detail } from './scene/flora.ts'
import { Scene } from './scene/Scene.tsx'
import { WEATHERS, type Weather } from './scene/weather.ts'
import { street } from './street/street.ts'
import { TENANCY_ATTRIBUTION, TENANTS } from './street/tenancy.ts'

export default function App() {
  // #walk in the URL opens straight into walking mode.
  const [walk, setWalk] = useState(() => window.location.hash === '#walk')
  const [detail, setDetail] = useState<Detail>('auto')
  const [weather, setWeather] = useState<Weather>('clear')
  const [muted, setMuted] = useState(false)
  const [torus, setTorus] = useState(false)
  // Remembered across reloads: someone who hid the text wants a clean view next time too.
  const [hudShown, setHudShown] = useState(() => localStorage.getItem('hud') !== 'hidden')
  const { width, length } = street.extent

  useEffect(() => {
    localStorage.setItem('hud', hudShown ? 'shown' : 'hidden')
  }, [hudShown])
  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (event.code === 'KeyH' && !event.repeat && !event.metaKey && !event.ctrlKey) {
        setHudShown((shown) => !shown)
      }
    }
    window.addEventListener('keydown', toggle)
    return () => window.removeEventListener('keydown', toggle)
  }, [])

  return (
    <>
      <Scene
        model={street}
        walk={walk}
        detail={detail}
        weather={weather}
        muted={muted}
        torus={walk && torus}
      />
      <nav className="views hud-toggle">
        <button aria-pressed={!hudShown} onClick={() => setHudShown((shown) => !shown)}>
          {hudShown ? 'Hide text (H)' : 'Show text (H)'}
        </button>
      </nav>
      <header className="hud" hidden={!hudShown}>
        <h1>华强北步行街 · Huaqiangbei walking street</h1>
        <nav className="views">
          <button aria-pressed={!walk} onClick={() => setWalk(false)}>
            Overview
          </button>
          <button aria-pressed={walk} onClick={() => setWalk(true)}>
            Walk
          </button>
        </nav>
        <nav className="views" aria-label="Plant detail">
          {(['auto', 0, 1, 2] as const).map((level) => (
            <button key={level} aria-pressed={level === detail} onClick={() => setDetail(level)}>
              {level === 'auto' ? 'Detail: auto' : level}
            </button>
          ))}
        </nav>
        <nav className="views" aria-label="Weather">
          {WEATHERS.map((kind) => (
            <button key={kind} aria-pressed={kind === weather} onClick={() => setWeather(kind)}>
              {kind === 'clear' ? '☀ Clear' : '☁ Cloudy'}
            </button>
          ))}
        </nav>
        {walk && (
          <nav className="views" aria-label="Sound">
            <button aria-pressed={!muted} onClick={() => setMuted(!muted)}>
              {muted ? '🔇 Sound off' : '🔊 Sound on'}
            </button>
            <button aria-pressed={torus} onClick={() => setTorus(!torus)}>
              {torus ? '∞ Torus on' : '∞ Torus off'}
            </button>
          </nav>
        )}
        <p>
          {length} m × {width} m · {street.buildings.length} buildings · north is away
        </p>
        <p>
          {walk
            ? 'W A S D to walk · drag or arrow keys to look · Shift or W W to run · Space to jump · Space Space to fly (Space up, Shift down)'
            : 'drag to orbit · scroll to zoom · right-drag to pan'}
        </p>
      </header>
      <footer className="attribution">
        {street.attribution}
        {TENANTS.length > 0 && ` · ${TENANCY_ATTRIBUTION}`}
        {walk && ' · Sounds: TwoWings (CC BY 3.0), Gravity Sound (CC BY 4.0) via Wikimedia Commons'}
      </footer>
    </>
  )
}
