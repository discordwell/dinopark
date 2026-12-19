/**
 * The test door's reference parks: their names, the one line the test page says of each, and how
 * each is built. Each is a scripted player's park in the new rules (src/core/frontback), built where it
 * is used (by the test page at load, by the tests and the tools) at the moment this build cuts to the
 * night, so no copy of one can go stale.
 */
import { ATTENTION, LATE_PARK, REFERENCE_ATTENTION, type AttentionAct } from '../data/frontBack.ts'
import { freeGrounds, groundSize, layGround } from '../frontback/grounds.ts'
import { nextPart, stakeCorners } from '../frontback/iceAge.ts'
import { W, type FbPark } from '../frontback/park.ts'
import { parkAtRound } from '../frontback/play.ts'
import type { PlayerName } from '../frontback/players.ts'
import { CUT_AFTER_ROUND } from '../view/fbFlow.ts'

// The three parks, picked again each time the cut moves (round thirteen: Series B's verdict, the
// headline's, then the IPO's own cut inside the Ice Age project): on seeds 1-60 for the optimiser and the
// careful player, the shortest night's tour, the longest, and a park with pens no keeper reaches
// (.audit/r13/refparks6.jsonl on lane/builder, from .audit/r13/tools/refparks.ts: tours of 82, 207 and 89
// cells against a median of 94). Since core round nine each is a late park (`latePark`): two raptor grounds
// on land its player left free (`node tools/core-owned.ts --where` prints what each owns and where).
export const REFERENCE_PARKS = {
  compact: "The optimiser's park on seed 4 at the IPO's cut, as a late park: nine pens and two raptor grounds, the Raptor Safari's 12 and the hunting ground's 10; 30 of its raptors loose at night and the tyrannosaur; the old night's tour is the shortest of the three.",
  sprawling: "The careful player's park on seed 33 at the IPO's cut, as a late park: twelve pens, most hunters behind moats, and two raptor grounds of 12 and 10; 26 raptors loose, no large animal; the band's walk is the longest of the three, 2.0 km.",
  exposed: "The optimiser's park on seed 16 at the IPO's cut, as a late park: thirteen pens, four raptor pens on wire, and two raptor grounds of 12 and 10, one beside the walk; 32 raptors loose, and the stake already past (B is the way).",
} as const

export type ReferenceParkName = keyof typeof REFERENCE_PARKS

export const REFERENCE_PARK_NAMES = Object.keys(REFERENCE_PARKS) as ReferenceParkName[]

export const isReferencePark = (name: string | null): name is ReferenceParkName => name !== null && Object.hasOwn(REFERENCE_PARKS, name)

/** Each park's scripted player and the seed whose site it was built on. */
export const REFERENCE_PLAYERS: Readonly<Record<ReferenceParkName, { readonly player: PlayerName; readonly seed: number }>> = {
  compact: { player: 'optimiser', seed: 4 },
  sprawling: { player: 'careful', seed: 33 },
  exposed: { player: 'optimiser', seed: 16 },
}

/** The scripted player's park the moment the cut round's verdict is read (the core's `parkAtRound`). */
export const parkAtTheCut = (seed: number, player: PlayerName): FbPark => parkAtRound(seed, player, CUT_AFTER_ROUND + 1)

/**
 * 06 section 5 item 1: the park as a late park, owning a night's worth of raptors where they live: each
 * of LATE_PARK's grounds, in its order, on the best piece of land the scripted player did not build on
 * (`freeGrounds`) that leaves the Ice Age's next part a place, its gate and the path to it laid, the park's cash as it was. The owner, 2026-12-19: "we need the
 * hostile dinosaur pool to draw from the pool of dinosaurs in your park."
 */
export function latePark(park: FbPark): FbPark {
  let out = park
  const staking = nextPart(park) !== null && stakeCorners(park).length > 0
  for (const g of LATE_PARK) {
    const near = new Set(out.grounds.flatMap((x) => x.cells.flatMap((c) => [c, c - 1, c + 1, c - W, c + W])))
    // The first piece of free land that leaves the Ice Age's next part a place to be staked: on the test page that stake is the cut.
    let laid: FbPark | undefined
    for (const cells of freeGrounds(out, groundSize(g.head), near)) {
      const next = layGround(out, { ...g, cells })
      if (!staking || stakeCorners(next).length > 0) { laid = next; break }
    }
    if (!laid) throw new Error(`latePark: no land for ${g.use}'s ${g.head} on map ${park.mapSeed}`)
    out = laid
  }
  // The grounds came with the late park: their ways are not the scripted player's spending.
  return { ...out, cashM: park.cashM }
}

/**
 * R150: the park with REFERENCE_ATTENTION's counts added to its first pen of the named species, so its night has a
 * leader the player cared for (attention.ts `leaderOf`).
 */
export function attended(park: FbPark, name: ReferenceParkName): FbPark {
  const { species, acts } = REFERENCE_ATTENTION[name]
  const pen = park.pens.find((p) => p.species === species)
  if (!pen) throw new Error(`attended: no ${species} in ${name}`)
  const was = park.attention[pen.id] ?? { named: 0, painted: 0, moved: 0, looked: 0, tower: 0 }
  const now = { ...was }
  for (const k of Object.keys(ATTENTION) as AttentionAct[]) now[k] += acts[k] ?? 0
  return { ...park, attention: { ...park.attention, [pen.id]: now } }
}

/** The reference park at the cut, as a late park (`latePark`), with its player's attention (`attended`). */
export function referencePark(name: ReferenceParkName): { readonly seed: number; readonly park: FbPark } {
  const { player, seed } = REFERENCE_PLAYERS[name]
  return { seed, park: attended(latePark(parkAtTheCut(seed, player)), name) }
}
