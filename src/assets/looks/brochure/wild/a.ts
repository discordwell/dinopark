import { random } from '../ink.ts'
import { head } from './a-head.ts'
import { bones } from './a-bones.ts'
import { crate } from './a-crate.ts'
import { truck, boat } from './a-wrecks.ts'
import { camp, rings, mast } from './a-field.ts'
import { hollow, house } from './a-ruins.ts'
import { crag, wire } from './a-edge.ts'
import type { WildHand } from './seam.ts'

const places = { head, bones, crate, truck, boat, camp, rings, mast, house, hollow }

export const handA: WildHand = {
  crag, wire,
  place(m, which, seed) {
    const r = random(913 + seed * 283)
    places[which](m, r)
  },
}
