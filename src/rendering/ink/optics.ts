import { InkPass } from './InkPass.tsx'
import { Atmosphere } from './Weather.tsx'

// The paved street and the flooded boardwalks share the same WebGL passes.
export const ink = {
  canvas: { shadows: true, flat: true },
  Lighting: Atmosphere,
  Effects: InkPass,
} as const
