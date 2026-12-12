import { useEffect, useMemo } from 'react'
import { probe, useProbe } from './probe.ts'
import { graphOf, tally } from './shaderGraph.ts'
import { GraphView } from './ShaderGraphView.tsx'

/**
 * The material of whatever was last clicked, as a node graph in a panel along
 * the bottom of the street. G or the button opens and closes it. While the
 * pipeline page is open (App.tsx) the graph is shown there instead.
 */
export function ShaderGraph() {
  const { open, specimen } = useProbe()
  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement | null)?.closest('input, textarea')
      if (event.code === 'KeyG' && !event.repeat && !event.metaKey && !event.ctrlKey && !typing) {
        probe.toggle()
      }
    }
    window.addEventListener('keydown', toggle)
    return () => window.removeEventListener('keydown', toggle)
  }, [])
  const graph = useMemo(
    () => (open && specimen ? graphOf(specimen.material) : null),
    [open, specimen],
  )

  if (!open) {
    return (
      <div className="sg-toggle">
        <button onClick={probe.toggle}>Shader graph (G)</button>
        {/* Its own window: the optics panel and this graph, off the street. */}
        <a href="/pipeline/" target="pipeline">
          <button>Pipeline window ↗</button>
        </a>
      </div>
    )
  }
  return (
    <section className="sg-panel">
      <header>
        <b>{specimen ? specimen.label : 'Shader graph'}</b>
        <span>{graph ? tally(graph) : 'Click any surface in the scene to see its material.'}</span>
        <button onClick={probe.toggle}>Close (G)</button>
      </header>
      {graph && specimen && <GraphView id={specimen.material.uuid} graph={graph} />}
    </section>
  )
}
