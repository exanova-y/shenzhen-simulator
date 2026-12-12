import GUI from 'lil-gui'
import { useEffect, useRef } from 'react'
import { commit, draft, revert, TUNING, unsaved } from './tuning.ts'

/**
 * The developer panel for the v2 optics: sliders over TUNING, which
 * the sun, sky and post-processing read every frame, so a change shows on the
 * next frame without a reload. Switched on in developer mode (App.tsx), over the
 * street or, while it is open, on the pipeline page (opticsLink.ts).
 *
 * lil-gui rather than Leva or Tweakpane: it binds to plain objects with no
 * React state in between, which is how these values are read, and it is the
 * panel three.js's own examples use, so the knobs look like the docs.
 */
interface RheostatProps {
  /** where the panel goes; floating over the street, below the Help button, if omitted */
  container?: HTMLElement
  /** after every edit, save and revert: the pipeline page sends TUNING on to the street */
  onEdit?: () => void
  /** bumped when TUNING was changed from outside, so the sliders catch up */
  version?: number
}

export function Rheostat({ container, onEdit, version }: RheostatProps) {
  const panel = useRef<GUI | null>(null)
  const edited = useRef(onEdit)
  useEffect(() => {
    edited.current = onEdit
  }, [onEdit])
  useEffect(() => {
    const gui = new GUI({ title: 'V2 optics', width: 290, container })
    panel.current = gui
    if (!container) {
      gui.domElement.style.top = '52px'
      gui.domElement.style.zIndex = '20'
    }

    const sun = gui.addFolder('Sun')
    sun.add(TUNING.sun, 'azimuth', 0, 360, 1).name('azimuth (° from N)')
    sun.add(TUNING.sun, 'elevation', 2, 90, 1).name('elevation (°)')
    sun.add(TUNING.sun, 'strength', 0, 20, 0.1).name('strength (× sky)')
    sun.addColor(TUNING.sun, 'color')

    const sky = gui.addFolder('Sky light')
    sky.add(TUNING.sky, 'fill', 0, 1.5, 0.01).name('fill (HDRI share)')
    sky.add(TUNING.sky, 'haze', 0, 3, 0.01).name('haze (per km)')
    sky.add(TUNING.sky, 'dome', 0, 1.5, 0.01).name('sky brightness (seen)')

    const shadow = gui.addFolder('Shadows').close()
    shadow.add(TUNING.shadow, 'bias', -0.003, 0.001, 0.00005)
    shadow.add(TUNING.shadow, 'normalBias', 0, 0.2, 0.005).name('normal bias')
    shadow.add(TUNING.shadow, 'intensity', 0, 1, 0.01).name('darkness')

    const occlusion = gui.addFolder('Contact occlusion (GTAO)')
    occlusion.add(TUNING.occlusion, 'radius', 0.05, 3, 0.05).name('radius (m)')
    occlusion.add(TUNING.occlusion, 'strength', 0, 4, 0.05)

    const bounce = gui.addFolder('Bounce light (SSGI)').close()
    bounce.add(TUNING.bounce, 'radius', 1, 30, 0.5).name('radius (m)')
    bounce.add(TUNING.bounce, 'intensity', 0, 30, 0.5)
    bounce.addColor(TUNING.bounce, 'tint')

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

    const palette = gui.addFolder('Palette (after AgX)')
    palette.add(TUNING.palette, 'mix', 0, 1, 0.01).name('palette mix')
    palette.add(TUNING.palette, 'purple', 0, 1, 0.01).name('violet shadows')
    palette.add(TUNING.palette, 'pull', 0, 1, 0.01).name('lightness to paint')

    const TITLE = 'V2 optics'
    const mark = () => gui.title(unsaved() ? `${TITLE} ● unsaved` : TITLE)
    gui.onChange(() => {
      draft()
      mark()
      edited.current?.()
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
        edited.current?.()
      },
    }
    gui.add(actions, 'save').name('Save to rendering.json')
    gui.add(actions, 'revert').name('Revert to rendering.json')
    mark()
    return () => {
      panel.current = null
      gui.destroy()
    }
  }, [container])
  useEffect(() => {
    panel.current?.controllersRecursive().forEach((c) => c.updateDisplay())
  }, [version])
  return null
}
