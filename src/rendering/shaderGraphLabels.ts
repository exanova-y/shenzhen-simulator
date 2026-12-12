/** A TSL node, seen only as far as the graph view needs: its type, its inputs, a few fields. */
export interface Loose {
  isNode: true
  uuid: string
  type: string
  _getChildren(): { property: string; index?: number | string; childNode: Loose }[]
  [field: string]: unknown
}

export interface Label {
  title: string
  detail?: string
  swatch?: string
}

const OPERATORS: Record<string, string> = {
  '+': 'Add',
  '-': 'Subtract',
  '*': 'Multiply',
  '/': 'Divide',
  '%': 'Modulo',
  '<': 'Less than',
  '>': 'Greater than',
  '<=': 'At most',
  '>=': 'At least',
  '==': 'Equal',
  '!=': 'Not equal',
  '&&': 'And',
  '||': 'Or',
}

const round = (n: number) => String(+n.toPrecision(3))
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** "MaterialReferenceNode" → "Material Reference" */
const spaced = (type: string) => type.replace(/Node$/, '').replace(/([a-z])([A-Z])/g, '$1 $2')

/** A constant or uniform's value, short enough for a box: a number, a vector's components, a colour. */
function value(v: unknown): Label {
  if (typeof v === 'number') return { title: round(v) }
  if (typeof v === 'boolean' || typeof v === 'string') return { title: String(v) }
  const o = v as Record<string, unknown> | null
  if (o?.isColor) {
    const hex = `#${(o as unknown as { getHexString(): string }).getHexString()}`
    return { title: hex, swatch: hex }
  }
  if (o && typeof o.x === 'number') {
    const parts = ['x', 'y', 'z', 'w'].map((k) => o[k]).filter((n) => typeof n === 'number')
    return { title: `(${parts.map(round).join(', ')})` }
  }
  return { title: o?.isTexture ? 'texture' : '…' }
}

/** The last folder and file of a texture's address, e.g. "slabs/color.jpg". */
function file(texture: unknown): string {
  const t = texture as { name?: string; source?: { data?: { src?: string } } } | null
  const src = t?.source?.data?.src
  if (typeof src !== 'string') return t?.name || 'generated'
  if (src.startsWith('data:') || src.startsWith('blob:')) return t?.name || 'embedded'
  return src.split('?')[0].split('/').slice(-2).join('/')
}

/** What to write on a node's box. */
export function describe(node: Loose): Label {
  const type = node.type
  if (type === 'OperatorNode') return { title: OPERATORS[node.op as string] ?? String(node.op) }
  if (type === 'MathNode') return { title: capital(String(node.method)) }
  if (type === 'ConstNode') return value(node.value)
  if (type === 'UniformNode') {
    const shown = value(node.value)
    const name = typeof node.name === 'string' && node.name ? `${node.name} = ` : ''
    return { title: 'Uniform', detail: name + shown.title, swatch: shown.swatch }
  }
  if (type.endsWith('TextureNode')) return { title: 'Texture', detail: file(node.value) }
  if (type === 'AttributeNode') return { title: 'Attribute', detail: String(node.attributeName) }
  if (type === 'SplitNode') return { title: 'Split', detail: String(node.components) }
  if (type === 'JoinNode') return { title: 'Combine' }
  if (type === 'ConvertNode') return { title: 'Convert', detail: String(node.convertTo) }
  if (type === 'MaterialNode') return { title: 'Material', detail: String(node.scope) }
  if (type.includes('Call')) {
    const fn = node.shaderNode as { layout?: { name?: string }; jsFunc?: { name?: string } } | null
    return { title: 'Function', detail: fn?.layout?.name || fn?.jsFunc?.name || undefined }
  }
  const named = typeof node.name === 'string' && node.name ? node.name : undefined
  const scope = typeof node.scope === 'string' ? node.scope : undefined
  // An inline Fn() has no type and no visible inputs: its body is code, built only when compiled.
  if (!type) return { title: 'Function', detail: named ?? 'inline code' }
  return { title: spaced(type), detail: named ?? scope }
}
