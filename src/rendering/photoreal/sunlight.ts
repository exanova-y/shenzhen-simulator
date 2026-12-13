import { DirectionalLight } from 'three'

/**
 * The one sun. Daylight.tsx aims, colours and shadows it; chain.ts's contact shadows march
 * toward it. Shared from here because the pipeline is built before Daylight mounts.
 */
export const SUN = new DirectionalLight()
