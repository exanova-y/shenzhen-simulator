// Everything that stands or goes up on the roofs, besides the ziplines: the shacks, the guards and
// their chairs (rooftops.ts), and the data centres the cranes are building.
import type { Cell } from '../physics/index.ts'
import type { Street } from '../street/types.ts'
import { Chairs } from './Chairs.tsx'
import { Construction } from './DataCentres.tsx'
import { Guards } from './Guards.tsx'
import { ROOFTOPS } from './rooftops.ts'
import { Shacks } from './Shack.tsx'

export function Rooftops({ street, cell }: { street: Street; cell: Cell | null }) {
  return (
    <>
      <Shacks shacks={ROOFTOPS.shacks} />
      <Chairs chairs={ROOFTOPS.chairs} />
      <Guards guards={ROOFTOPS.guards} />
      <Construction street={street} cell={cell} />
    </>
  )
}
