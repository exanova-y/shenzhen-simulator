import { CHROMA } from './chroma/gamut.ts'

/**
 * The street's Jensen (scene/Jensen.tsx, scene/JensenJacket.tsx) seen from his left side, at a run:
 * flat SVG so it draws before any model or texture has arrived. Drawn at 100 px to the figure
 * metre, so the numbers below are the figure's own (x forward → right, z up → minus y), with
 * the feet at y 160. One liberty: the card is turned to face the viewer, since edge-on it
 * would be a sliver and the fans are what make it a GPU. The limbs swing in loader.css; each
 * is a group rotated about its own origin, the hip or shoulder.
 */
const INK = CHROMA.jensenLoader.ink
const SKIN = CHROMA.jensenLoader.skin
const HAIR = CHROMA.jensenLoader.hair
const HIDE = CHROMA.jensenLoader.hide
const METAL = CHROMA.jensenLoader.metal
const LINE = { stroke: INK, strokeWidth: 2 }

/** A short box leg (0.2 m) and the flat ellipsoid foot under it, hip at the origin. */
function Leg({ className, shade }: { className: string; shade: string }) {
  return (
    <g className={`limb ${className}`}>
      <rect x="-10" y="0" width="20" height="20" fill={shade} {...LINE} />
      <ellipse cx="5" cy="23" rx="17" ry="5" fill={INK} />
    </g>
  )
}

/** The hanging sleeve, cuff seam and mitten hand, shoulder at the origin. */
function Arm({ className }: { className: string }) {
  return (
    <g className={`limb ${className}`}>
      <path d="M-7.5 0 h15 l1 36 h-17 z" fill={HIDE} {...LINE} />
      <path d="M-8.5 32 h17" stroke={CHROMA.jensenLoader.seam} strokeWidth="2" />
      <circle cx="0" cy="40" r="8.5" fill={SKIN} {...LINE} />
    </g>
  )
}

/** The card, face on: dark board, green plate, two black fans; centred at the origin. */
function Card() {
  return (
    <g transform="translate(100 76)">
      <rect
        x="-21"
        y="-10"
        width="42"
        height="20"
        rx="1.5"
        fill={CHROMA.jensenLoader.cardBoard}
        {...LINE}
      />
      <rect x="-18" y="-7" width="36" height="14" fill={CHROMA.jensenLoader.cardPlate} />
      {[-9, 9].map((cx) => (
        <g key={cx} className="fan" style={{ transformOrigin: `${cx}px 0px` }}>
          <circle cx={cx} cy="0" r="5.5" fill={INK} />
          <path
            d={`M${cx - 4} 0 h8 M${cx} -4 v8`}
            stroke={CHROMA.jensenLoader.fanCross}
            strokeWidth="1.5"
          />
        </g>
      ))}
    </g>
  )
}

/** Head, hair cap, swept fringe, one eye in its frame, eyebrow and smile, from the side. */
function Head() {
  return (
    <g>
      <ellipse cx="60" cy="44" rx="36" ry="38" fill={SKIN} {...LINE} />
      <ellipse cx="55" cy="35" rx="37" ry="34" fill={HAIR} {...LINE} />
      <ellipse
        cx="80"
        cy="13"
        rx="20"
        ry="10"
        transform="rotate(-14 80 13)"
        fill={HAIR}
        {...LINE}
      />
      <ellipse
        cx="94"
        cy="40"
        rx="5"
        ry="12"
        fill={CHROMA.jensenLoader.eyeWhite}
        stroke={INK}
        strokeWidth="1.5"
      />
      <circle cx="97.5" cy="42" r="2" fill={INK} />
      {/* The rectangular frame, edge on, and its arm back to the ear. */}
      <rect x="97" y="27" width="3" height="27" fill={INK} />
      <path d="M97 33 h-24" stroke={INK} strokeWidth="2.5" />
      <path
        d="M90 23 l8 -2"
        stroke={CHROMA.jensenLoader.brow}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M93 62 q2.5 2 5 -1" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  )
}

export function Sprinter() {
  return (
    <svg
      className="sprinter"
      viewBox="-4 -14 148 184"
      role="img"
      aria-label="Jensen running with a GPU"
    >
      <ellipse
        className="shadow"
        cx="62"
        cy="160"
        rx="40"
        ry="5"
        fill={CHROMA.jensenLoader.shadow}
        fillOpacity={0x22 / 255}
      />
      <g className="dust" fill={CHROMA.jensenLoader.dust}>
        <circle cx="18" cy="154" r="4" />
        <circle cx="9" cy="148" r="3" />
        <circle cx="4" cy="156" r="2" />
      </g>
      {/* Leaning into the run, about the feet. */}
      <g className="body">
        <g transform="rotate(7 60 160)">
          {/* The hips sit apart, the far one back and in shadow, so both legs show all through the stride. */}
          <g transform="translate(50 133)">
            <Leg className="leg far" shade={CHROMA.jensenLoader.farLeg} />
          </g>
          <g transform="translate(60 87)">
            <Arm className="arm far" />
          </g>
          <g transform="translate(70 133)">
            <Leg className="leg near" shade={CHROMA.jensenLoader.nearLeg} />
          </g>
          {/* The jacket: a cone, wider at the hem, with a glossy streak down the leather. */}
          <path d="M37 80 q23 -6 46 0 L93 135 H27 Z" fill={HIDE} {...LINE} />
          <path
            d="M70 84 q8 22 12 46"
            stroke={CHROMA.jensenLoader.leatherGloss}
            strokeWidth="3"
            fill="none"
          />
          <path d="M85 88 L91 130" stroke={METAL} strokeWidth="2" />
          <rect x="53" y="77" width="16" height="4" rx="1" fill={HIDE} {...LINE} />
          <circle cx="66" cy="79" r="1.6" fill={METAL} />
          <rect x="26" y="129" width="68" height="6" fill={CHROMA.jensenLoader.seam} />
          <rect x="91" y="127.5" width="3" height="9" fill={METAL} />
          {/* The card arm, held out forward from the far shoulder, the hand under the card. */}
          <path d="M66 94 H95" stroke={HIDE} strokeWidth="16" strokeLinecap="round" />
          <circle cx="97" cy="92" r="8.5" fill={SKIN} {...LINE} />
          <Card />
          <Head />
          <g transform="translate(60 87)">
            <Arm className="arm near" />
          </g>
        </g>
      </g>
    </svg>
  )
}
