import GUI from 'lil-gui'
import { useEffect } from 'react'
import { commit, draft, revert, TUNING, unsaved } from './tuning.ts'

/**
 * The developer panel for the photoreal optics: sliders over TUNING, which
 * the sun, sky and post-processing read every frame, so a change shows on the
 * next frame without a reload. Shown in developer mode (` key) only.
 *
 * lil-gui rather than Leva or Tweakpane: it binds to plain objects with no
 * React state in between, which is how these values are read, and it is the
 * panel three.js's own examples use, so the knobs look like the docs.
 */
export function Rheostat() {
  useEffect(() => {
    const gui = new GUI({ title: 'Photoreal optics', width: 290 })
    // Below the Help button rather than over it.
    gui.domElement.style.top = '52px'
    gui.domElement.style.zIndex = '20'

    const sun = gui.addFolder('Sun')
    sun.add(TUNING.sun, 'azimuth', 0, 360, 1).name('azimuth (° from N)')
    sun.add(TUNING.sun, 'elevation', 2, 90, 1).name('elevation (°)')
    sun.add(TUNING.sun, 'strength', 0, 20, 0.1).name('strength (× sky)')
    sun.addColor(TUNING.sun, 'color')

    const sky = gui.addFolder('Sky light')
    sky.add(TUNING.sky, 'fill', 0, 1.5, 0.01).name('fill (HDRI share)')
    sky.add(TUNING.sky, 'haze', 0, 3, 0.01).name('haze (per km)')

    const shadow = gui.addFolder('Shadows').close()
    shadow.add(TUNING.shadow, 'bias', -0.003, 0.001, 0.00005)
    shadow.add(TUNING.shadow, 'normalBias', 0, 0.2, 0.005).name('normal bias')

    const occlusion = gui.addFolder('Contact occlusion (GTAO)')
    occlusion.add(TUNING.occlusion, 'radius', 0.05, 3, 0.05).name('radius (m)')
    occlusion.add(TUNING.occlusion, 'strength', 0, 4, 0.05)

    const bounce = gui.addFolder('Bounce light (SSGI)').close()
    bounce.add(TUNING.bounce, 'radius', 1, 30, 0.5).name('radius (m)')
    bounce.add(TUNING.bounce, 'intensity', 0, 30, 0.5)

    const water = gui.addFolder('Water and glass')
    water.add(TUNING.water, 'ripple', 0, 3, 0.05).name('ripples (0 = mirror)')
    water.add(TUNING.water, 'skyReflectance', 0, 12, 0.1).name('sky in reflections')

    const reflection = gui.addFolder('Reflections (SSR)').close()
    reflection.add(TUNING.reflection, 'intensity', 0, 2, 0.01)
    reflection.add(TUNING.reflection, 'distance', 1, 200, 1).name('distance (m)')
    reflection.add(TUNING.reflection, 'thickness', 0.01, 2, 0.01)

    const grade = gui.addFolder('Grade (before AgX)')
    grade.add(TUNING.grade, 'exposure', 0.1, 4, 0.01)
    grade.add(TUNING.grade, 'contrast', 0.5, 2, 0.01)
    grade.add(TUNING.grade, 'saturation', 0, 2, 0.01)
    grade.add(TUNING.grade, 'warmth', -0.2, 0.2, 0.005)
    grade.add(TUNING.grade, 'shadeCool', -0.2, 0.2, 0.005).name('cool shadows')

    const TITLE = 'Photoreal optics'
    const mark = () => gui.title(unsaved() ? `${TITLE} ● unsaved` : TITLE)
    gui.onChange(() => {
      draft()
      mark()
    })
    const actions = {
      save: () => {
        commit()
          .then(() => gui.title(`${TITLE} ✓ saved`))
          .catch(() => gui.title(`${TITLE} ✗ save needs pnpm dev`))
      },
      revert: () => {
        revert()
        gui.controllersRecursive().forEach((c) => c.updateDisplay())
        mark()
      },
    }
    gui.add(actions, 'save').name('Save to rendering.json')
    gui.add(actions, 'revert').name('Revert to rendering.json')
    mark()
    return () => gui.destroy()
  }, [])
  return null
}
