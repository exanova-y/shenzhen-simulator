import { useEffect, useState } from 'react'
import { PHOTOREAL, switchOptics } from './rendering/regime.ts'
import { Rheostat } from './rendering/Rheostat.tsx'
import { IrresponsibilityScore, Notice } from './IrresponsibilityScore.tsx'
import { Reticle } from './Reticle.tsx'
import { Credit } from './MusicSource.tsx'
import { Help } from './Help.tsx'
import { Loader } from './Loader.tsx'
import { Pockets } from './Inventory.tsx'
import { Held } from './activeItem.tsx'
import { Wallet } from './totalCash.tsx'
import { Agenda } from './Agenda.tsx'
import { Broke } from './Gameover.tsx'
import { Keycaps } from './Keycaps.tsx'
import { Readout } from './Readout.tsx'
import type { Detail } from './scene/lodPlants.ts'
import { Scene } from './scene/Scene.tsx'
import { WEATHERS, type Weather } from './scene/weather.ts'
import { street } from './street/street.ts'

export default function App() {
  // Walking unless the overview was the last view chosen (developer mode) or #overview is asked for.
  const [walk, setWalk] = useState(
    () => window.location.hash !== '#overview' && localStorage.getItem('view') !== 'overview',
  )
  const [detail, setDetail] = useState<Detail>('auto')
  const [weather, setWeather] = useState<Weather>('clear')
  const [muted, setMuted] = useState(false)
  // On unless switched off: the street is meant to go on for ever.
  const [torus, setTorus] = useState(() => localStorage.getItem('torus') !== 'off')
  // Open on a first visit, so help.md is seen; closing it with H is remembered across reloads.
  const [hudShown, setHudShown] = useState(() => localStorage.getItem('help') !== 'closed')
  // The view, plant-detail, weather, torus and sound switches, map facts and debug readout are
  // for working on the street, not walking it: hidden unless developer mode is on (` key).
  const [developer, setDeveloper] = useState(() => localStorage.getItem('developer') === 'on')
  const { width, length } = street.extent

  useEffect(() => {
    localStorage.setItem('help', hudShown ? 'open' : 'closed')
  }, [hudShown])
  useEffect(() => {
    localStorage.setItem('developer', developer ? 'on' : 'off')
  }, [developer])
  useEffect(() => {
    localStorage.setItem('view', walk ? 'walk' : 'overview')
  }, [walk])
  useEffect(() => {
    localStorage.setItem('torus', torus ? 'on' : 'off')
  }, [torus])
  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (event.code === 'KeyH' && !event.repeat && !event.metaKey && !event.ctrlKey) {
        setHudShown((shown) => !shown)
      }
      if (event.code === 'Backquote' && !event.repeat) setDeveloper((on) => !on)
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
      <IrresponsibilityScore />
      {walk && <Reticle />}
      {walk && <Credit />}
      <Notice />
      {walk && <Wallet />}
      {walk && <Agenda />}
      {walk && <Broke />}
      {walk && <Pockets />}
      {walk && <Held />}
      {walk && <Keycaps />}
      {/* The world outside the help, dimmed while it is open; a click on it closes the help. */}
      {hudShown && <div className="shade" onClick={() => setHudShown(false)} />}
      <nav className="views hud-toggle">
        <button aria-pressed={hudShown} onClick={() => setHudShown((shown) => !shown)}>
          Help (H)
        </button>
      </nav>
      {developer && PHOTOREAL && <Rheostat />}
      <header className="hud" hidden={!hudShown}>
        <h1>华强北步行街 - Huaqiangbei walking street</h1>
        <Help walk={walk} />
        {developer && (
          <>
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
                <button
                  key={level}
                  aria-pressed={level === detail}
                  onClick={() => setDetail(level)}
                >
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
              <button
                aria-pressed={PHOTOREAL}
                onClick={() => switchOptics(PHOTOREAL ? 'ink' : 'photoreal')}
              >
                {PHOTOREAL ? '◐ Photoreal' : '◐ Ink'}
              </button>
              {walk && (
                <button aria-pressed={torus} onClick={() => setTorus(!torus)}>
                  {torus ? '∞ Torus on' : '∞ Torus off'}
                </button>
              )}
              {walk && (
                <button aria-pressed={!muted} onClick={() => setMuted(!muted)}>
                  {muted ? 'Sound off' : 'Sound on'}
                </button>
              )}
            </nav>
            <p>
              {length} m × {width} m map including {street.buildings.length} buildings. Data from
              OpenStreetMap.
            </p>
            {walk && <Readout />}
          </>
        )}
        <nav className="views" aria-label="Developer mode">
          <button aria-pressed={developer} onClick={() => setDeveloper(!developer)}>
            Developer mode (`)
          </button>
        </nav>
      </header>
      <footer className="attribution">Data from OpenStreetMap</footer>
      <Loader />
    </>
  )
}
