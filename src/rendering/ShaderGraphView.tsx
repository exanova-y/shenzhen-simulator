import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  useNodesInitialized,
  useReactFlow,
} from '@xyflow/react'
import type { Edge, Node, NodeProps } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useEffect, useMemo } from 'react'
import type { Graph, Vertex } from './shaderGraph.ts'
import './shaderGraph.css'

// px between columns and between rows; boxes are about 170 × 48.
const PITCH = { x: 230, y: 62 }

type Box = Node<Vertex & Record<string, unknown>, 'box'>

function BoxNode({ data }: NodeProps<Box>) {
  return (
    <div className={`sg-box sg-${data.kind}`}>
      {data.kind !== 'input' && <Handle type="target" position={Position.Left} />}
      <div className="sg-title">
        {data.swatch && <i style={{ background: data.swatch }} />}
        {data.title}
      </div>
      {data.detail && <div className="sg-detail">{data.detail}</div>}
      {data.kind !== 'output' && <Handle type="source" position={Position.Right} />}
    </div>
  )
}

const nodeTypes = { box: BoxNode }

/**
 * Fits the view once the boxes are measured, and again when the window is shown.
 * fitView alone fits on mount, and a graph that arrives while the pipeline page is
 * a background tab mounts unmeasured, so it was left zoomed into one corner.
 */
function Refit() {
  const { fitView } = useReactFlow()
  const measured = useNodesInitialized()
  useEffect(() => {
    if (measured) void fitView()
    const shown = () => document.visibilityState === 'visible' && void fitView()
    document.addEventListener('visibilitychange', shown)
    return () => document.removeEventListener('visibilitychange', shown)
  }, [measured, fitView])
  return null
}

/**
 * A material graph drawn as a shader-graph editor draws one: inputs on the
 * left, the slots the lighting reads on the right. Read-only; pan, zoom and
 * drag boxes to untangle. Used in the street (ShaderGraph.tsx) and on the
 * pipeline page (pipeline.tsx); `id` names the material, so a new one refits the view.
 */
export function GraphView({ id, graph }: { id: string; graph: Graph }) {
  const flow = useMemo(() => {
    const nodes: Box[] = graph.vertices.map((v) => ({
      id: v.id,
      type: 'box',
      position: { x: -v.column * PITCH.x, y: v.row * PITCH.y },
      data: { ...v },
    }))
    const edges: Edge[] = graph.wires.map((w, i) => ({
      id: `${i}`,
      source: w.from,
      target: w.to,
      label: w.port,
      className: w.to.startsWith('out:') ? 'sg-out' : undefined,
    }))
    return { nodes, edges }
  }, [graph])
  return (
    <ReactFlow
      key={id}
      defaultNodes={flow.nodes}
      defaultEdges={flow.edges}
      nodeTypes={nodeTypes}
      nodesConnectable={false}
      minZoom={0.05}
      fitView
    >
      <Background />
      <Controls showInteractive={false} />
      <Refit />
    </ReactFlow>
  )
}
