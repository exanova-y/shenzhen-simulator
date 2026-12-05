import { WebGPURenderer } from 'three/webgpu'

/**
 * The photoreal renderer, for <Canvas gl>. Browsers without WebGPU get the
 * same renderer on its WebGL 2 backend: the node materials and the
 * post-processing chain are written in TSL, which compiles to either.
 * No MSAA: TRAA resolves edges from the jittered history instead, and MSAA
 * would multiply the size of every attachment in the G-buffer.
 */
export async function photoreal({ canvas }: { canvas: unknown }) {
  const renderer = new WebGPURenderer({
    canvas: canvas as HTMLCanvasElement,
    antialias: false,
    powerPreference: 'high-performance',
    // The G-buffer (colour, albedo, normal, gloss, velocity) needs 40 bytes per
    // pixel; WebGPU's default ceiling is 32. Every Apple-silicon and desktop GPU
    // offers 64 or more.
    requiredLimits: { maxColorAttachmentBytesPerSample: 64 },
  })
  await renderer.init()
  return renderer
}
