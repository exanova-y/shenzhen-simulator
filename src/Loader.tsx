import { useProgress } from '@react-three/drei'
import { useEffect, useState } from 'react'
import { arrive } from './gameController.ts'
import { Sprinter } from './JensenLoader.tsx'
import './loader.css'

// ms the loaders must stay idle before the street counts as loaded: three's loaders start in
// bursts (a model, then its textures), so a brief 100 % between bursts is not the end.
const SETTLE = 600
// ms with nothing started at all: a fully cached visit may never wake the loading manager.
const IDLE = 1500
const FADE = 500 // ms; matches .loader's opacity transition

/** The file name a loader is fetching, without its folders or query, for the caption. */
const leaf = (url: string) => url.split(/[?#]/)[0].split('/').pop() ?? url

/**
 * The cover over the first load of the street: Jensen running with his card above a green bar
 * fed by three's DefaultLoadingManager (drei's useProgress), gone for good once loading settles.
 */
export function Loader() {
  const { active, progress, loaded, total, item } = useProgress()
  const [done, setDone] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    if (active) return
    const wait = total === 0 ? IDLE : progress >= 100 ? SETTLE : null
    if (wait === null) return
    const timer = setTimeout(() => setDone(true), wait)
    return () => clearTimeout(timer)
  }, [active, progress, total])

  useEffect(() => {
    if (!done) return
    arrive()
    const timer = setTimeout(() => setGone(true), FADE)
    return () => clearTimeout(timer)
  }, [done])

  if (gone) return null
  const shown = done ? 100 : Math.min(progress, 99.5)
  return (
    <div className="loader" data-done={done} role="progressbar" aria-valuenow={Math.round(shown)}>
      <h1>Sprinting to 华强北 with the GPUs!</h1>
      <Sprinter />
      <p className="loader-status">
        {done ? 'Arrived.' : 'Carrying the GPU…'}
        <br />
        <small>
          Assets: {loaded}/{total}, Load: {shown.toFixed(1)}%
        </small>
      </p>
      <div className="loader-track">
        <div className="loader-fill" style={{ width: `${Math.max(shown, 6)}%` }} />
      </div>
      <p className="loader-item">{item && !done ? `▶ ${leaf(item)}` : ' '}</p>
    </div>
  )
}
