import type { ReactNode } from 'react'
import type { Item } from './street/economics.ts'

/** A bare graphics card: board, two fans, gold edge connector. No maker's livery. */
function Card() {
  return (
    <svg viewBox="0 0 48 32" aria-hidden="true">
      <rect x="2" y="4" width="44" height="20" rx="2" fill="#2b2f36" stroke="#8a929e" />
      <circle cx="15" cy="14" r="7" fill="#15181c" stroke="#5c6470" />
      <circle cx="33" cy="14" r="7" fill="#15181c" stroke="#5c6470" />
      <path d="M15 8v12M9 14h12M33 8v12M27 14h12" stroke="#5c6470" strokeWidth="1.2" />
      <rect x="8" y="24" width="28" height="4" fill="#d4a62a" />
      <rect x="2" y="4" width="3" height="24" fill="#9aa3ad" />
    </svg>
  )
}

/** A phone face on: rounded slab, dark screen, the notch. */
function Phone() {
  return (
    <svg viewBox="0 0 48 32" aria-hidden="true">
      <rect x="15" y="1" width="18" height="30" rx="3" fill="#d9d9de" stroke="#8a929e" />
      <rect x="17" y="3" width="14" height="26" rx="2" fill="#15181c" />
      <rect x="21" y="3" width="6" height="2" rx="1" fill="#2b2f36" />
    </svg>
  )
}

/** A precision driver beside a row of bits. */
function Screws() {
  return (
    <svg viewBox="0 0 48 32" aria-hidden="true">
      <rect x="4" y="13" width="18" height="6" rx="2" fill="#e8590c" />
      <rect x="22" y="15" width="12" height="2" fill="#9aa3ad" />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={36 + k * 3.5} y="10" width="2.5" height="12" fill="#c9ccd1" />
      ))}
    </svg>
  )
}

// Each part drawn as it lies on the bench, in the colours of its held model (scene/Viewmodel.tsx).
const PARTS: Partial<Record<Item, ReactNode>> = {
  // A bare panel: black glass with a faint blue sheen across one corner.
  oled: (
    <>
      <rect x="15" y="1" width="18" height="30" rx="2" fill="#0d0f12" stroke="#5c6470" />
      <path d="M17 3h9l-9 12z" fill="#3a6f9a" opacity="0.5" />
    </>
  ),
  // The L-shaped logic board, its processor and memory packages, gold test pads.
  board: (
    <>
      <path d="M14 2h20v28h-8V14h-12z" fill="#1f6b3a" stroke="#2e9e2e" />
      <rect x="25" y="5" width="7" height="7" fill="#15181c" />
      <rect x="17" y="6" width="5" height="4" fill="#15181c" />
      <rect x="28" y="16" width="4" height="10" fill="#c9ccd1" />
      {[18, 21].map((x) => (
        <circle key={x} cx={x} cy="11.5" r="0.9" fill="#d4a62a" />
      ))}
    </>
  ),
  // The rear camera block: two lenses on a dark square, the flash between.
  camera: (
    <>
      <rect x="12" y="4" width="24" height="24" rx="5" fill="#15181c" stroke="#5c6470" />
      {[
        [19, 11],
        [29, 21],
      ].map(([cx, cy]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r="5" fill="#2b2f36" stroke="#9aa3ad" />
          <circle cx={cx} cy={cy} r="2.2" fill="#3a6f9a" />
        </g>
      ))}
      <circle cx="29" cy="10" r="1.6" fill="#f5e6a3" />
    </>
  ),
  // The empty aluminium frame, seen from the back: rounded slab with the camera cut-out.
  chassis: (
    <>
      <rect x="15" y="1" width="18" height="30" rx="3" fill="#c9ccd1" stroke="#8a929e" />
      <rect x="17" y="3" width="7" height="7" rx="2" fill="#8a929e" />
    </>
  ),
  // A pouch cell: dark foil, a printed label, the flex lead at the top.
  battery: (
    <>
      <rect x="15" y="5" width="18" height="25" rx="1.5" fill="#2a2a2e" stroke="#5c6470" />
      <rect x="17" y="12" width="14" height="8" fill="#e8f5e9" />
      <path d="M19 15h10M19 17h6" stroke="#2a2a2e" strokeWidth="1" />
      <rect x="21" y="1" width="6" height="4" fill="#d4a62a" />
    </>
  ),
  // The MagSafe coil: a copper spiral round a ring of magnets.
  coil: (
    <>
      {[12, 9, 6].map((r) => (
        <circle key={r} cx="24" cy="16" r={r} fill="none" stroke="#b8733a" strokeWidth="2" />
      ))}
      <circle cx="24" cy="16" r="3" fill="#5c6470" />
    </>
  ),
  // Proximity and Face ID sensors on a strip of flex cable.
  sensors: (
    <>
      <path d="M4 18h30l6-6h4" fill="none" stroke="#d4a62a" strokeWidth="3" />
      {[10, 20, 30].map((x) => (
        <rect key={x} x={x - 3} y="13" width="6" height="10" rx="1" fill="#1f6b3a" />
      ))}
      {[10, 20, 30].map((x) => (
        <circle key={x} cx={x} cy="18" r="1.5" fill="#15181c" />
      ))}
    </>
  ),
}

/** The picture in an inventory slot for `item`. */
export function Glyph({ item }: { item: Item }) {
  if (item === 'gpu') return <Card />
  if (item === 'phone') return <Phone />
  if (item === 'screws') return <Screws />
  return (
    <svg viewBox="0 0 48 32" aria-hidden="true">
      {PARTS[item]}
    </svg>
  )
}
