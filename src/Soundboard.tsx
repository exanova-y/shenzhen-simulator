import './soundboard.css'
import { Echogram } from './Echogram.tsx'
// import { Oscilloscope } from './Oscilloscope.tsx'
// import { Spectrogram } from './Spectrogram.tsx'

/**
 * How the store song reaches the walker, bottom left: where it travels
 * (Echogram), and what the street does to it on the way (Spectrogram over
 * Oscilloscope, each comparing the song as released with the song as heard).
 */
export function Soundboard() {
  return (
    <aside className="soundboard" aria-label="Sound">
      <Echogram />
      {/* The spectrum visualizers are switched off for now; uncomment these and their imports to
          bring them back.
      <div>
        <Spectrogram />
        <Oscilloscope />
      </div>
      */}
    </aside>
  )
}
