import { useEffect, useState } from 'react'
import { studyView } from './rendering/default/camphorStudy.ts'
import { FLOODED, V2, switchOptics } from './rendering/regime.ts'
import { Rheostat } from './rendering/Rheostat.tsx'
import { ShaderGraph } from './rendering/ShaderGraph.tsx'
import { listen, useLinked } from './rendering/opticsLink.ts'
import { IrresponsibilityScore, Notice } from './IrresponsibilityScore.tsx'
import { LotusPrompt } from './LotusPrompt.tsx'
import { Reticle } from './Reticle.tsx'
import { LiveCaption } from './LiveCaption.tsx'
import { RainbowPreview } from './RainbowPreview.tsx'
import { Credit } from './MusicSource.tsx'
import { Soundboard } from './Soundboard.tsx'
import { Help } from './Help.tsx'
import { Loader } from './Loader.tsx'
import { Pockets } from './Inventory.tsx'
import { Wallet } from './totalCash.tsx'
import { Readout } from './Readout.tsx'
import { usePersisted } from './usePersisted.ts'
import type { Detail } from './scene/lodPlants.ts'
import { Scene } from './scene/Scene.tsx'
import { WEATHERS, type Weather } from './scene/weather.ts'
import { street } from './street/street.ts'

// v2 can hand its optics panel and shader graph to the pipeline page (/pipeline/).
if (V2) listen()

export default function App() {
  const linked = useLinked()
  // Walking unless the overview was the last view chosen (developer mode) or #overview is asked for.
  const [walk, setWalk] = useState(
    () =>
      !!studyView ||
      (window.location.hash !== '#overview' && localStorage.getItem('view') !== 'overview'),
  )
  const [detail, setDetail] = useState<Detail>('auto')
  const [weather, setWeather] = useState<Weather>('clear')
  const [muted, setMuted] = useState(false)
  // On unless switched off: the street is meant to go on for ever.
  const [torus, setTorus] = usePersisted('torus', true)
  const [oneill, setOneill] = usePersisted('oneill', true)
  // The sound panels (Soundboard) and the optics panel (Rheostat) are switched in developer
  // mode. Photoreal keeps its own memory of the sound panels, hidden until asked for, so the
  // view is the picture rather than instruments over it.
  const [audioscape, setAudioscape] = usePersisted(V2 ? 'audioscape:photoreal' : 'audioscape', !V2)
  const [rheostat, setRheostat] = usePersisted('rheostat', false)
  // Open on a first visit, so help.md is seen; closing it with H is remembered across reloads.
  const [hudShown, setHudShown] = useState(() => localStorage.getItem('help') !== 'closed')
  // The view, plant-detail, weather, torus, sound and audioscape switches, map facts and
  // debug readout are for working on the street, not walking it: hidden unless developer
  // mode is on (` key).
  const [developer, setDeveloper] = usePersisted('developer', false)
  const { width, length } = street.extent

  useEffect(() => {
    localStorage.setItem('help', hudShown ? 'open' : 'closed')
  }, [hudShown])
  useEffect(() => {
    if (!studyView) localStorage.setItem('view', walk ? 'walk' : 'overview')
  }, [walk])
  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (event.code === 'KeyH' && !event.repeat && !event.metaKey && !event.ctrlKey) {
        setHudShown((shown) => !shown)
      }
      if (event.code === 'Backquote' && !event.repeat) setDeveloper((on) => !on)
    }
    window.addEventListener('keydown', toggle)
    return () => window.removeEventListener('keydown', toggle)
  }, [setDeveloper])

  return (
    <>
      <Scene
        model={street}
        walk={walk}
        detail={detail}
        weather={weather}
        muted={muted}
        torus={walk && torus}
        oneill={oneill}
      />
      {/* Cash and score share one block, top left. */}
      <div className="tally hud-caption">
        {walk && <Wallet />}
        <IrresponsibilityScore />
      </div>
      {walk && <Reticle />}
      {walk && <LiveCaption />}
      {walk && FLOODED && <LotusPrompt />}
      <div className="lower-left">
        {walk && audioscape && <Soundboard />}
        {walk && <Credit />}
        <RainbowPreview />
      </div>
      <Notice />
      {walk && <Pockets />}
      {/* The world outside the help, dimmed while it is open; a click on it closes the help. */}
      {hudShown && <div className="shade" onClick={() => setHudShown(false)} />}
      <nav className="views hud-toggle">
        <button aria-pressed={hudShown} onClick={() => setHudShown((shown) => !shown)}>
          Help (H)
        </button>
      </nav>
      {V2 && rheostat && !linked && <Rheostat />}
      {V2 && !linked && <ShaderGraph />}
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
              <button
                onClick={() =>
                  window.open(`${import.meta.env.BASE_URL}habitat.html`, '_blank', 'noopener')
                }
              >
                Blender preview ↗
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
              <button aria-pressed={V2} onClick={() => switchOptics(V2 ? 'ink' : 'v2')}>
                {V2 ? '◐ Photoreal' : '◐ Ink'}
              </button>
              {!V2 && (
                <button
                  aria-pressed={FLOODED}
                  onClick={() => switchOptics(FLOODED ? 'ink' : 'ink-v2')}
                >
                  {FLOODED ? '≋ Ink-v2: boardwalks' : '≋ Ink-v2 off'}
                </button>
              )}
              {V2 && (
                <button aria-pressed={rheostat} onClick={() => setRheostat(!rheostat)}>
                  {rheostat ? 'Optics panel shown' : 'Optics panel hidden'}
                </button>
              )}
              {walk && (
                <button aria-pressed={torus} onClick={() => setTorus(!torus)}>
                  {torus ? '∞ Torus on' : '∞ Torus off'}
                </button>
              )}
              {walk && torus && !V2 && (
                <button aria-pressed={oneill} onClick={() => setOneill(!oneill)}>
                  {oneill ? '◎ O’Neill cylinder' : '◎ Stanford torus'}
                </button>
              )}
              {walk && (
                <button aria-pressed={!muted} onClick={() => setMuted(!muted)}>
                  {muted ? 'Sound off' : 'Sound on'}
                </button>
              )}
              {walk && (
                <button aria-pressed={audioscape} onClick={() => setAudioscape(!audioscape)}>
                  {audioscape ? 'Audioscape shown' : 'Audioscape hidden'}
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
      <footer className="attribution hud-caption">Data from OpenStreetMap</footer>
      <Loader />
    </>
  )
}
