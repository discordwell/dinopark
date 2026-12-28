/** R448, R449: the drawing of the small rooms under the later zones of a kind (./seam.ts), a file for each kind's three. */
import { HALL_IDS } from '../../../../../core/data/halls.ts'
import { LATER_IDS, type LaterId } from '../../../../../core/data/laterHalls.ts'
import type { LaterRoom } from './seam.ts'
import { plain } from './plain.ts'

/** The room of a hall's number (core/view/hallView.ts `hallIndex`); undefined: it is an area's whole hall (../index.ts). */
export const laterOf = (hall: number): LaterRoom | undefined => { const id = LATER_IDS[hall - HALL_IDS.length]; return id === undefined ? undefined : later[id] }

export const later:Readonly<Record<LaterId, LaterRoom>> = {
  trays: plain('trays'), nursery: plain('nursery'), shells: plain('shells'),
  stocks: plain('stocks'), forge: plain('forge'), hay: plain('hay'),
  windlass: plain('windlass'), cabin: plain('cabin'), drums: plain('drums'),
  truck: plain('truck'), butts: plain('butts'), ice: plain('ice'),
  mews: plain('mews'), fish: plain('fish'), bones: plain('bones'),
  saw: plain('saw'), caps: plain('caps'), cage: plain('cage'),
  lost: plain('lost'), heads: plain('heads'), wash: plain('wash'),
  kitchen: plain('kitchen'), boilers: plain('boilers'), linen: plain('linen'),
}
