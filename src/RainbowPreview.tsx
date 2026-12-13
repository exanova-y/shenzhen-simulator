import { useBlastPalette } from './chroma/useBlastPalette.ts'

export function RainbowPreview() {
  const { colors } = useBlastPalette()
  return (
    <div className="rainbow-preview" role="img" aria-label="Rainbow colors, inner to outer edge">
      {colors.map((color, index) => (
        <span key={index} style={{ backgroundColor: color }} />
      ))}
    </div>
  )
}
