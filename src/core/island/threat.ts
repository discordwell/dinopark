/**
 * The threat meter on the island (07 sections 10 and 13: "The threat meter ... reads as it always did: one number for
 * the park"; R148's meter, src/core/frontback/threat.ts). One number from 0 to 1: how dangerous the island's animals
 * look, on average, for how well they are watched. Each pen, herd and pack is one of the average, as each pen is at
 * the zoo: its kind's marks (THREAT), its zone's fence (a moat as a moat, a fence as electric wire, else wire) and a
 * station in its zone. No keepers on the island, so none watch. It decides nothing.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES, THREAT, type FenceKind } from '../data/frontBack.ts'
import type { Island } from './state.ts'
import { oursOf } from './zones.ts'

export function islandThreat(island: Island): number {
  const looks: number[] = []
  for (const z of oursOf(island)) {
    const fence: FenceKind = z.buildings.moat ? 'moat' : z.buildings.fence ? 'electric' : 'wire'
    const watched = z.buildings.stations > 0 ? THREAT.station : 1
    const kinds: SpeciesId[] = [...z.pens.map((p) => p.species), ...(z.herd ? [z.herd.kind] : []), ...(z.pack ? [z.pack.kind] : [])]
    for (const k of kinds) {
      let look = THREAT.animal
      for (const t of FB_SPECIES[k].tags) look += THREAT.marks[t as keyof typeof THREAT.marks] ?? 0
      looks.push(look * THREAT.fence[fence] * watched)
    }
  }
  return looks.length ? Math.min(1, looks.reduce((a, b) => a + b, 0) / looks.length / THREAT.most) : 0
}
