import { useEffect, useRef, useState } from 'react'
import { join } from './rendering/opticsLink.ts'
import type { Shown } from './rendering/opticsLink.ts'
import { Rheostat } from './rendering/Rheostat.tsx'
import { tally } from './rendering/shaderGraph.ts'
import { GraphView } from './rendering/ShaderGraphView.tsx'
import './pipeline.css'

/**
 * The rendering pipeline page: the v2 optics panel down the left and, filling
 * the rest, the shader graph of whatever is clicked in the street. The street
 * runs in another tab; the two talk over opticsLink.ts.
 */
export function PipelinePage() {
  const [shown, setShown] = useState<Shown | null>(null)
  // Bumped when the street sends its values, so the sliders show them.
  const [version, setVersion] = useState(0)
  const [heard, setHeard] = useState(false)
  const [dock, setDock] = useState<HTMLElement | null>(null)
  const send = useRef<() => void>(() => {})
  useEffect(() => {
    const line = join({
      graph: setShown,
      tuning: () => {
        setHeard(true)
        setVersion((v) => v + 1)
      },
    })
    send.current = line.send
    return line.close
  }, [])
  return (
    <main className="pl">
      <aside ref={setDock}>
        {dock && <Rheostat container={dock} onEdit={() => send.current()} version={version} />}
      </aside>
      <section className="sg-panel pl-graph">
        <header>
          <b>{shown ? shown.label : 'Shader graph'}</b>
          <span>
            {shown
              ? tally(shown.graph)
              : heard
                ? 'Click any surface in the street to see its material here.'
                : 'Waiting for the street: open it with ?optics=v2 in another tab of this browser.'}
          </span>
        </header>
        {shown && <GraphView id={shown.id} graph={shown.graph} />}
      </section>
    </main>
  )
}
