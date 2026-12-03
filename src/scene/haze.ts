import { Color } from 'three'
import { SKY } from './weather.ts'

/**
 * The sky's colour at the horizon, in the renderer's working colour space.
 * Atmosphere keeps it in step with the weather; on a torus, distant things
 * fade into it (InkPass).
 */
export const haze = new Color(SKY.horizon)
