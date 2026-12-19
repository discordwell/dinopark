// core-facts.ts: the facts proxy.mjs reads, taken from the game's own band (05 rule 12, src/core/frontback/band.ts)
// on the parks the measured tables were played on. It imports src/, so it runs on a worker:
//   ~/coordinator/bin/on-worker.sh dinopark-w1 r5 'node docs/design/round-5/research/night/core-facts.ts'
// (from a committed HEAD that carries this file), or with the file sent inline. It prints one JSON line a park,
// variant and pull. Its output of 2026-12-19, on design/island 1669aef4, is core-facts.jsonl beside it.
//
// Variants: `late` is a test park as it is today (core nine's late park: a Raptor Safari of 12 and a hunting
// ground of 10 on open ground beside its pens); `nogrounds` is the same park with its grounds taken out of the
// cut, so the band adds 05's raptors as on the plain address (gameplay's "nogrounds" table); `old` is the park
// the scripted player built, before core nine (gameplay's step-2 table, the oracle's after-band rows); `six` is a
// six-round park (`playGame`). Distances are straight lines between 24 m cell centres, as the band measures.
import { BAND_05 } from '../../../../../src/core/data/frontBack.ts'
import { bandOf, siteOf } from '../../../../../src/core/frontback/band.ts'
import { cutOf, type CutPark } from '../../../../../src/core/frontback/cut.ts'
import { W, type FbPark } from '../../../../../src/core/frontback/park.ts'
import { playGame } from '../../../../../src/core/frontback/play.ts'
import type { PlayerName } from '../../../../../src/core/frontback/players.ts'
import { referencePark, REFERENCE_PLAYERS, savedCut, type ReferenceParkName } from '../../../../../src/core/testing/referenceParks.ts'

const band = BAND_05 as { pull: number }
const col = (c: number): number => c % W
const row = (c: number): number => Math.floor(c / W)
const metres = (a: number, b: number): number => BAND_05.cellM * Math.hypot(col(a) - col(b), row(a) - row(b))
const r0 = Math.round

function line(name: string, variant: string, cut: CutPark, seed: number, full: boolean): void {
  const site = siteOf(cut)
  const b = bandOf(site, seed)
  const near = (n: number): { m: number; along: number } => {
    let m = Infinity, along = 0
    b.tour.forEach((t, i) => { const d = metres(n, t); if (d < m) { m = d; along = i * BAND_05.cellM } })
    return { m, along }
  }
  const species = (pen: number | null): string | null => (pen === null ? null : cut.pens.find((p) => p.id === pen)?.species ?? null)
  const packs = b.packs.map((p) => {
    const w = near(p.node)
    return {
      kind: p.kind, size: p.size, held: p.held, pen: species(p.pen),
      ground: p.ground === null ? null : cut.grounds.find((g) => g.id === p.ground)?.use ?? null,
      fromWalkM: r0(w.m), alongM: r0(w.along), fromDoorM: r0(metres(p.node, site.start)),
    }
  })
  const awake = packs.filter((p) => !p.held)
  // The longest stretch of the walk with no awake pack within one earshot (48 m) of it.
  let gapM = 0, run = 0
  b.tour.forEach((t, i) => {
    if (b.packs.some((p) => !p.held && metres(p.node, t) <= BAND_05.carryM)) run = 0
    else { run += i ? BAND_05.cellM : 0; gapM = Math.max(gapM, run) }
  })
  const out: Record<string, unknown> = {
    name, variant, pull: band.pull, seed, walkM: b.tourM, jobs: b.jobs.length, k: b.k, own: b.own, middle: b.middle,
    want: r0(b.own + band.pull * (b.middle - b.own)), served: b.served,
    awake: awake.reduce((s, p) => s + p.size, 0), asleep: packs.filter((p) => p.held).reduce((s, p) => s + p.size, 0),
    inReach: awake.filter((p) => p.fromWalkM <= BAND_05.carryM).reduce((s, p) => s + p.size, 0),
    packsInReach: awake.filter((p) => p.fromWalkM <= BAND_05.carryM).length, gapM,
    rounds: b.rounds, racks: [...b.racks.values()], stations: site.stations.length, larges: b.larges.length,
    bigOne: species(b.bigOne),
  }
  if (full) {
    out.packs = packs
    out.grounds = cut.grounds.map((g) => ({
      use: g.use, species: g.species, head: g.head, cells: g.cells.length, out: g.out,
      gateFromWalkM: r0(near(g.front).m), nearestM: r0(Math.min(...g.cells.map((c) => near(c).m))),
      farthestM: r0(Math.max(...g.cells.map((c) => near(c).m))), fromDoorM: r0(Math.min(...g.cells.map((c) => metres(c, site.start)))),
    }))
    out.large = b.larges.map((l) => ({ species: species(l.pen), fromWalkM: r0(near(l.node).m), fromDoorM: r0(metres(l.node, site.start)) }))
    out.stationList = site.stations.map((s) => ({
      built: s.built, armoury: s.armoury, fromDoorM: r0(metres(s.node, site.start)), fromWalkM: r0(near(s.node).m), alongM: r0(near(s.node).along), rack: b.racks.get(s.node) ?? 0,
    }))
    out.pens = cut.pens.filter((p) => p.hunter || p.large).map((p) => ({ species: p.species, count: p.count, packs: p.packs, fence: p.fence, out: p.out, headline: p.id === cut.headline }))
  }
  console.log(JSON.stringify(out))
}

const refs = Object.keys(REFERENCE_PLAYERS) as ReferenceParkName[]
// The six-round parks are the builder's play of rounds 4 to 6 (playGame), not saved parks: they go with those rounds (07 step 10).
const six: [PlayerName, number][] = [['follower', 1], ['optimiser', 30], ['careful', 60]]
const sixParks = six.map(([player, seed]): [string, FbPark] => [`six-${player}-${seed}`, playGame(seed, player).park])
for (const pull of [0.3, 0.5]) {
  band.pull = pull
  for (const name of refs) {
    const late = cutOf(referencePark(name).park)
    for (const seed of [1, 2, 3]) line(name, 'late', late, seed, pull === 0.5 && seed === 1)
    line(name, 'nogrounds', { ...late, grounds: [] }, 1, false)
    line(name, 'old', cutOf(savedCut(name)), 1, false)
  }
  for (const [name, park] of sixParks) line(name, 'six', cutOf(park), 1, false)
}
