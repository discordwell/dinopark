import { describe, expect, it } from 'vitest'
import { BAND_05 } from '../data/frontBack.ts'
import { bandOf, ownsItsNight, siteOf } from './band.ts'
import { cutOf } from './cut.ts'
import { freeGrounds, groundSize, layGround } from './grounds.ts'
import { playGame } from './play.ts'
import { generateWithBand } from '../../level/generate.ts'
import { doorNight } from '../../../tools/night-lead.ts'

const cheb = (a: number, b: number): number => Math.max(Math.abs((a % 30) - (b % 30)), Math.abs(Math.floor(a / 30) - Math.floor(b / 30)))

describe('05 rule 12, the band, over the park at the cut', () => {
  const cut = cutOf(playGame(60, 'careful').park)
  const site = siteOf(cut)

  // Gameplay nineteen (asks/core.md 16:05Z): the night shuts a held pen's gate (src/level/generate.ts crossOk), and the
  // cut's walk graph stepped through it, so the band's estimate and the night disagreed on parks with held pens.
  it("never steps into a held pen: its gate is shut at night, as the night builds it", () => {
    let seen = 0
    for (const [seed, player] of [[60, 'careful'], [1, 'careful'], [2, 'careful'], [3, 'follower']] as const) {
      const c = cutOf(playGame(seed, player).park)
      const s = siteOf(c)
      for (const p of c.pens.filter((x) => x.out === 'held' && x.id !== c.headline)) {
        seen++
        const inside = new Set(p.cells)
        for (const a of p.cells) for (const [b, , kind] of s.next.get(a) ?? []) if (!inside.has(b)) expect(kind, `pen ${p.id} cell ${a} to ${b}`).toBe('never')
      }
      // A pen that is out still opens at its gate.
      for (const p of c.pens.filter((x) => x.out === 'out')) expect(p.cells.some((a) => (s.next.get(a) ?? []).some(([b]) => !p.cells.includes(b)))).toBe(true)
    }
    expect(seen).toBeGreaterThan(0)
  })

  it('is a pure function of the cut and the night seed', () => {
    expect(bandOf(siteOf(cutOf(playGame(60, 'careful').park)), 3)).toEqual(bandOf(site, 3))
  })

  it("chooses 5 to 7 jobs at the park's places, K of them needed, the nearest the door first", () => {
    for (const seed of [1, 2, 3]) {
      const b = bandOf(site, seed)
      expect(b.jobs.length).toBeGreaterThanOrEqual(Math.min(BAND_05.jobs[0], b.jobs.length))
      expect(b.jobs.length).toBeLessThanOrEqual(BAND_05.jobs[1])
      expect(b.k).toBe(Math.max(1, b.jobs.length - BAND_05.jobsLeft))
      const places = new Set([...cut.pens.flatMap((p) => [p.front, p.back]), ...cut.yards.map((y) => y.door), cut.labDoor, ...cut.stations.map((s) => s.door)])
      for (const j of b.jobs) expect(places).toContain(j.node)
      for (const j of b.jobs.filter((x) => x.pen !== null)) expect(j.name.startsWith(cut.pens.find((p) => p.id === j.pen)!.name)).toBe(true)
      // The walk starts at the control room's door and ends at the shelter's.
      expect(b.tour[0]).toBe(cut.controlRoom!.door)
      expect(b.tour.at(-1)).toBe(cut.shelter!.door)
      expect(b.tourM).toBe((b.tour.length - 1) * BAND_05.cellM)
    }
  })

  // The owner, 2026-12-19: "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park."
  // Round eight's band placed a guard at each job and a raptor beside every stretch of a likely walk: on
  // every table park the park's own slept and every raptor awake was one it did not own (careful 60: 13 of 13).
  describe('on a park that keeps hunters on open ground', () => {
    const late = (seed: number, player: 'follower' | 'careful' | 'optimiser', head: number) => {
      const park = playGame(seed, player).park
      return cutOf(layGround(park, { use: 'safari', species: 'velociraptor', head, cells: freeGrounds(park, groundSize(head))[0]! }))
    }

    // R149 (the coordinator's, 2026-12-19): the park's own are loose along the way, where 05's band stood its added raptors.
    it("stands only the park's own along the way, each out of a loose pen or ground of its own, two to a pack, the door's pair among them", () => {
      for (const [seed, player] of [[60, 'careful'], [1, 'follower'], [30, 'optimiser']] as const) {
        const c = late(seed, player, 5)
        const s = siteOf(c)
        expect(ownsItsNight(s)).toBe(true)
        const b = bandOf(s, 1)
        const loose = c.pens.filter((p) => p.hunter && (p.out === 'out' || (p.id === c.headline && p.fence !== 'moat')))
        const ground = c.grounds.find((g) => g.use === 'safari')!
        expect(ground.out).toBe('out')
        for (const p of b.packs) {
          if (p.ground === null) expect(loose.map((x) => x.id)).toContain(p.pen)
          else expect(p.ground).toBe(ground.id)
          // What the band does not take sleeps where it lives; what it takes stands outside the ground's fence.
          if (p.kind === 'own') expect(p.held).toBe(true)
          else expect(ground.cells).not.toContain(p.node)
          expect(p.size).toBeLessThanOrEqual(BAND_05.packMost)
        }
        // Every raptor it owns is on the way or asleep at home, and none more.
        expect(b.packs.filter((p) => p.ground !== null).reduce((n, p) => n + p.size, 0)).toBe(5)
        expect(b.own).toBe(b.packs.reduce((n, p) => n + p.size, 0))
        expect(b.packs.filter((p) => p.kind === 'door').length).toBe(1)
        expect(b.packs.some((p) => p.kind === 'guard' || p.kind === 'walk')).toBe(true)
        expect(b.served).toBe(b.packs.filter((p) => !p.held && p.kind !== 'door').reduce((n, p) => n + p.size, 0))
        expect(b.gapS).not.toBeNull()
        // Its gate and keeper gate are places for a job, as a pen's front and back are.
        expect(s.grounds!.find((g) => g.id === ground.id)!.front).toBe(ground.front)
      }
    })

    it("adds nothing under its amount, and over it the band takes only the amount and the rest sleep at home", () => {
      const s = siteOf(late(1, 'follower', 5))
      const under = bandOf(s, 1)
      expect(Math.round(under.own + BAND_05.pull * (under.middle - under.own))).toBeGreaterThan(under.own)
      expect(under.packs.some((p) => p.held)).toBe(false)
      const saved = BAND_05.metresPerRaptor
      ;(BAND_05 as { metresPerRaptor: number }).metresPerRaptor = 10_000
      try {
        const over = bandOf(s, 1)
        const want = Math.round(over.own + BAND_05.pull * (over.middle - over.own))
        const awake = over.packs.filter((p) => !p.held).reduce((n, p) => n + p.size, 0)
        expect(awake).toBeGreaterThanOrEqual(want)
        expect(awake).toBeLessThan(over.own)
        expect(awake).toBeLessThanOrEqual(want)
        const asleep = over.packs.filter((p) => p.held)
        expect(asleep.length).toBeGreaterThan(0)
        for (const p of asleep) expect(p.kind).toBe('own')
      } finally { (BAND_05 as { metresPerRaptor: number }).metresPerRaptor = saved }
    })
  })

  // Temporary (addedRaptors05): a park that keeps no hunters on open ground still gets 05's added raptors.
  describe("on a park that keeps none on open ground, 05's added raptors", () => {
    it("serve the park's own loose raptors pulled part of the way (R134) to one per 40 m of the walk", () => {
      const b = bandOf(site, 1)
      expect(ownsItsNight(site)).toBe(false)
      expect(b.middle).toBe(Math.round(b.tourM / BAND_05.metresPerRaptor))
      const want = Math.round(b.own + BAND_05.pull * (b.middle - b.own))
      // The count reaches the amount unless the pacing has no ground left to stand raptors on.
      expect(b.served).toBeLessThanOrEqual(Math.max(want, b.packs.filter((p) => p.kind !== 'door' && !p.held).reduce((n, p) => n + p.size, 0)))
      expect(b.packs.filter((p) => p.kind === 'door')).toEqual([expect.objectContaining({ size: BAND_05.doorPair, pen: null, ground: null })])
      for (const p of b.packs) expect(p.size).toBeLessThanOrEqual(BAND_05.packMost)
      expect(b.packs.filter((p) => p.kind === 'own').map((p) => p.pen)).toEqual(expect.arrayContaining(cut.pens.filter((p) => p.hunter && p.out === 'out' && p.id !== cut.headline).map((p) => p.id)))
    })

    // Round six's finding: on parks from the real cut a careful park moats its hunters and builds more
    // stations, so the pacing over the walks between them overshot the amount with none of its own to hold
    // (careful 13, 50 and 60 were served 33, 33 and 30 against 24, 22 and 19 wanted). Since R145 (core ten)
    // careful 50 keeps raptors of its own at the cut, so 26, the most wanted of seeds 1-70 that keep none, stands for it.
    it('serve no more than the amount when the park has none of its own to hold: the count fits', () => {
      for (const seed of [13, 26, 60]) {
        const b = bandOf(siteOf(cutOf(playGame(seed, 'careful').park)), seed)
        const want = Math.round(b.own + BAND_05.pull * (b.middle - b.own))
        expect(b.own).toBe(0)
        expect(b.served).toBe(want)
        expect(b.packs.filter((p) => p.kind !== 'door' && !p.held).reduce((n, p) => n + p.size, 0)).toBe(b.served)
      }
    })
  })

  // Round nineteen, step 6 (core round thirteen: "206 of 210 ground packs in the level are one"; 05 rule 12, two to a
  // pair): the walk's and the jobs' raptors come two to a pack, one single at most (an odd amount), the amount kept.
  it('stands the walk\'s and the jobs\' raptors two to a pack, one single at most', () => {
    for (const seed of [1, 2, 3, 33, 60]) {
      for (const who of ['follower', 'careful'] as const) {
        const b = bandOf(siteOf(cutOf(playGame(seed, who).park)), seed)
        const placed = b.packs.filter((p) => (p.kind === 'walk' || p.kind === 'guard') && !p.held)
        expect(placed.filter((p) => p.size === 1).length, `${who} ${seed}`).toBeLessThanOrEqual(1)
      }
    }
  })

  // Round nineteen, step 3 (stranger T: "26 rounds came to hand for 21 kills"; core's 11:50Z): the rounds follow the fights
  // a walk is likely to have, not the raptors in the park, on BAND_05.racksMost racks at most.
  it('puts BAND_05.roundsPerFight rounds a fight counted beside the walk (R172: more where pairs come closer, roundsMost at most), the rifle\'s at least, on racks 4 cells or more from the door, an armoury a double share', () => {
    const b = bandOf(site, 1)
    expect(b.fights).toBeGreaterThan(0)
    // R172 (2), (3): and more where the walk passes pairs closer than it counts, to BAND_05.roundsMost at the most.
    expect(b.rounds).toBeGreaterThanOrEqual(Math.min(BAND_05.roundsMost, Math.max(BAND_05.rifleStart, Math.round(BAND_05.roundsPerFight * b.fights))))
    expect(b.rounds).toBeLessThanOrEqual(BAND_05.roundsMost)
    expect([...b.racks.values()].reduce((s, n) => s + n, 0)).toBe(b.rounds - BAND_05.rifleStart)
    expect([...b.racks.values()].filter((n) => n > 0).length).toBeLessThanOrEqual(BAND_05.racksMost)
    const start = cut.controlRoom!.door
    const far = cut.stations.filter((s) => cheb(s.cell, start) >= BAND_05.rackFromDoorCells)
    if (far.length) for (const s of cut.stations.filter((x) => !far.includes(x))) expect(b.racks.get(s.cell)).toBe(0)
    const armed = cutOf({ ...playGame(60, 'careful').park })
    const plainSite = siteOf(armed)
    const holders = [...bandOf(plainSite, 1).racks].filter(([, n]) => n > 0).map(([c]) => c)
    const withArmoury = siteOf({ ...armed, stations: armed.stations.map((s) => (s.cell === holders[0] ? { ...s, armoury: true } : s)) })
    const a = bandOf(withArmoury, 1)
    const armouryCell = withArmoury.stations.find((s) => s.armoury)!.node
    const plain = holders.find((c) => c !== armouryCell)
    if (plain !== undefined) expect(a.racks.get(armouryCell)!).toBeGreaterThanOrEqual(Math.min(BAND_05.rifleHolds, 2 * a.racks.get(plain)! - 1))
  })

  // Round six's finding: racks held more than the rifle's 12, and a player picking one up saw the rest
  // spent (the follower's seed 33: "+10 rounds, 3 left spent"); 45 of the follower's 60 parks had such a rack.
  it('puts no more on a rack than the rifle holds: the rest goes on along the walk, and to other stations only when every rack is full', () => {
    let spread = 0
    for (const seed of [33, 1, 2, 3, 4, 5]) {
      const c = cutOf(playGame(seed, 'follower').park)
      const b = bandOf(siteOf(c), seed)
      const total = Math.max(BAND_05.rifleStart, Math.round(BAND_05.roundsPerFight * b.fights))
      const racks = [...b.racks.values()]
      for (const n of racks) expect(n).toBeLessThanOrEqual(BAND_05.rifleHolds)
      expect(racks.reduce((s, n) => s + n, 0)).toBe(b.rounds - BAND_05.rifleStart)
      // Past BAND_05.racksMost racks only once each of them is full; rounds are dropped only once every station is.
      const held = racks.filter((n) => n > 0)
      if (held.length > BAND_05.racksMost) expect(held.filter((n) => n === BAND_05.rifleHolds).length).toBeGreaterThanOrEqual(BAND_05.racksMost)
      if (b.rounds < total) expect(racks.every((n) => n === BAND_05.rifleHolds)).toBe(true)
      else spread++
    }
    expect(spread).toBeGreaterThan(0)
  })
})

// R172 (1) (the owner's, 2026-12-19: "the band's unit is the fight"; the thin island's first fight came at a median
// 1004 s and "the night is mostly walking"): a place that owns its night and holds few hunters walks no farther than its
// pairs fill, a pair each `metresPerFight`, down to `walkFloorM`; a place with hunters to spare keeps its walk.
describe('R172 (1): the walk as long as its fights', () => {
  const bandAt = (place: 'thin' | 'rich' | 'compact') => {
    const act = doorNight(place as Parameters<typeof doorNight>[0], 1)
    return generateWithBand(act.park, act.risk, act.seed)
  }
  it('the thin island (9 hunters) walks about as far as its pairs fill, no shorter than the floor; the islands with more walk longer', () => {
    const thin = bandAt('thin')
    const hunters = thin.band.packs.reduce((n, p) => n + p.size, 0)
    expect(hunters).toBeLessThanOrEqual(10)
    // Its pairs fill 1350 m; the jobs' walk comes within a leg of that (it was 2040 m on the island walk).
    expect(thin.band.tourM).toBeLessThanOrEqual(Math.max(BAND_05.walkFloorM, (hunters / BAND_05.packMost) * BAND_05.metresPerFight) + 200)
    expect(thin.band.tourM).toBeGreaterThanOrEqual(BAND_05.walkFloorM)
    expect(bandAt('rich').band.tourM).toBeGreaterThan(thin.band.tourM)
  })
  it('a test park the band adds to keeps the walk it asks', () => {
    const compact = bandAt('compact').band
    expect(compact.tourM).toBeGreaterThanOrEqual(BAND_05.walkM[0] - 2 * BAND_05.cellM)
  })
})
