/**
 * What the zoo hands the island at the move (R273): its money, its animals in crates by name and coat with what each was
 * born with (R290) and what the player had done with it, its gondola's cabins, colours, name and tune (R288), its coasters on paper (R325), and the kinds
 * of escape it had met. And, for looking at the island by itself, the zoo a scripted
 * player leaves: one played on the same running clock, through its closing year, so that it lands with what a player lands with.
 */
import { played } from '../playsBy.ts'
import type { CaseKind } from '../control/state.ts'
import { genesOf } from '../data/genes.ts'
import { packingOf } from '../frontback/packing.ts'
import { penById, type FbPark } from '../frontback/park.ts'
import { drawingsLeft } from '../frontback/coasterAct.ts'
import { crateOf } from '../frontback/lineAct.ts'
import { playRunning, type Builder } from '../running/play.ts'
import type { Run } from '../running/state.ts'
import { givenOf } from './given.ts'
import type { ZooLeft } from './state.ts'

export const zooLeft = (park: FbPark, cashM: number, met: readonly CaseKind[] = [], more: Pick<ZooLeft, 'councilM' | 'given' | 'month'> = {}): ZooLeft => ({
  cashM, met, ...more, ...((c) => (c ? { gondola: c } : {}))(crateOf(park)), ...((d) => (d.length ? { drawings: d } : {}))(drawingsLeft(park)),
  ...((k) => (k.length ? { kept: k } : {}))(packingOf(park).kept), ...((g) => (g.length ? { garden: g } : {}))(packingOf(park).garden), ...(park.asked ? { asked: park.asked } : {}),
  // Whoever went before, and whoever stands there yet and does not come along.
  ...((g) => (g.length ? { gone: g } : {}))([...(park.gone ?? []), ...park.pens.flatMap((p) => (packingOf(park).animals.some((a) => a.pen === p.id) ? [] : [p.name]))]),
  // What was made for it goes with it: the list the zoo's last card was read from.
  crates: packingOf(park).animals.map((a) => {
    const p = penById(park, a.pen)!
    return { species: a.species, name: a.name, ...(a.coat ? { coat: a.coat } : {}), genes: genesOf(p, park.mapSeed, p.id), ...(p.carer === undefined ? {} : { carer: p.carer }), ...(park.attention[p.id] ? { care: park.attention[p.id]! } : {}), ...(a.look ? { look: a.look } : {}), ...(a.casts.length ? { casts: a.casts } : {}), ...(a.had.length ? { had: a.had } : {}), ...(a.wood ? { wood: a.wood } : {}), ...(a.own.length ? { own: a.own } : {}), ...(p.fence === 'electric' ? { strong: true as const } : {}) }
  }).concat(packingOf(park).ahead.map((a) => ({ species: a.species, name: a.name, genes: genesOf(a, park.mapSeed, `ahead:${a.key}`), ...(a.wood ? { wood: a.wood } : {}) }))),
})

/** All that goes along from a zoo that has been left. */
export function leftOf(run: Run): ZooLeft {
  const { cashM, councilM, waited } = run.move!.moved!, given = givenOf(run)
  // The ship lands with the next month; and those the crates stood packed have gone by as well.
  return zooLeft(run.park, cashM, run.met, { councilM, month: run.park.day + 1 + waited, ...(given.length ? { given } : {}) })
}

const lefts = new Map<string, ZooLeft>()
/** The running zoo of a scripted builder at its last card: `?areas=1`, and the measuring tools. Played once for each number: a test file asked for the same one fourteen times, at two seconds each (2027-01-01). */
export function landingZoo(seed: number, builder: Builder = 'follower', coasters?: 'good' | 'careless'): ZooLeft {
  const key = [seed, builder, coasters].join(), known = lefts.get(key)
  if (known) return known
  const left = played('zoo', [seed, builder, coasters ?? null], () => leftOf(playRunning(seed, builder, { leaves: true, ...(coasters ? { coasters } : {}) }).run))
  lefts.set(key, left)
  return left
}
