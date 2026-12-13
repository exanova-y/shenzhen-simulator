import { Daylight } from './Daylight.tsx'
import { Pipeline } from './Pipeline.tsx'
import { Probe } from './Probe.tsx'
import { v2 } from './renderer.ts'

export const photoreal = {
  canvas: { shadows: 'percentage', flat: false, gl: v2 },
  Lighting: Daylight,
  // The material probe inspects surfaces from this pipeline's shader graph.
  Effects() {
    return (
      <>
        <Pipeline />
        <Probe />
      </>
    )
  },
} as const
