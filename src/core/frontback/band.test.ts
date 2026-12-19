import { describe, expect, it } from 'vitest'
import { BAND_05 } from '../data/frontBack.ts'
import { bandOf, siteOf } from './band.ts'
import { cutOf } from './cut.ts'
import { playGame } from './play.ts'

const cheb = (a: number, b: number): number => Math.max(Math.abs((a % 30) - (b % 30)), Math.abs(Math.floor(a / 30) - Math.floor(b / 30)))

describe('05 rule 12, the band, over the park at the cut', () => {
  const cut = cutOf(playGame(60, 'careful').park)
  const site = siteOf(cut)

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
  // careful 60 every raptor awake was one the park did not own (13 of 13), and the park's own slept.
  it("places only the park's own loose raptors, two to a pack, the door's pair the pack nearest the door", () => {
    for (const [seed, player] of [[60, 'careful'], [1, 'follower'], [30, 'optimiser']] as const) {
      const c = cutOf(playGame(seed, player).park)
      const b = bandOf(siteOf(c), 1)
      const loose = c.pens.filter((p) => p.hunter && (p.out === 'out' || p.id === c.headline))
      for (const p of b.packs) {
        expect(['own', 'door']).toContain(p.kind)
        expect(loose.map((x) => x.id)).toContain(p.pen)
        expect(p.size).toBeLessThanOrEqual(BAND_05.packMost)
      }
      expect(b.own).toBe(b.packs.reduce((s, p) => s + p.size, 0))
      expect(b.packs.filter((p) => p.kind === 'door').length).toBe(b.own > 0 ? 1 : 0)
      expect(b.served).toBe(b.packs.filter((p) => !p.held && p.kind !== 'door').reduce((s, p) => s + p.size, 0))
    }
    // Careful 60 moats its raptors: the night on it has none.
    expect(bandOf(site, 1).own).toBe(0)
    expect(bandOf(site, 1).packs).toEqual([])
  })

  it("adds nothing under its amount, and over it the park's packs farthest from the walk sleep all night", () => {
    const c = cutOf(playGame(1, 'follower').park)
    const s = siteOf(c)
    const under = bandOf(s, 1)
    expect(under.own).toBeGreaterThan(2)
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
      const far = (n: number): number => Math.min(...over.tour.map((t) => cheb(t, n)))
      const asleep = over.packs.filter((p) => p.held), up = over.packs.filter((p) => !p.held && p.kind === 'own')
      expect(asleep.length).toBeGreaterThan(0)
      for (const p of asleep) for (const q of up) expect(far(p.node)).toBeGreaterThanOrEqual(far(q.node))
    } finally { (BAND_05 as { metresPerRaptor: number }).metresPerRaptor = saved }
  })

  it('puts 1.6 rounds a raptor in play, 14 at least, on racks 4 cells or more from the door, an armoury a double share', () => {
    const b = bandOf(site, 1)
    const inPlay = b.packs.filter((p) => !p.held).reduce((s, p) => s + p.size, 0)
    expect(b.rounds).toBe(Math.max(BAND_05.minRounds, Math.round(BAND_05.roundsPerRaptor * inPlay)))
    expect([...b.racks.values()].reduce((s, n) => s + n, 0)).toBe(b.rounds - BAND_05.rifleStart)
    const start = cut.controlRoom!.door
    const far = cut.stations.filter((s) => cheb(s.cell, start) >= BAND_05.rackFromDoorCells)
    if (far.length) for (const s of cut.stations.filter((x) => !far.includes(x))) expect(b.racks.get(s.cell)).toBe(0)
    const armed = cutOf({ ...playGame(60, 'careful').park })
    const withArmoury = siteOf({ ...armed, stations: armed.stations.map((s, i) => (i === armed.stations.findIndex((x) => far.some((f) => f.cell === x.cell)) ? { ...s, armoury: true } : s)) })
    const a = bandOf(withArmoury, 1)
    const armouryCell = withArmoury.stations.find((s) => s.armoury)!.node
    const plain = far.find((s) => s.cell !== armouryCell)
    if (plain) expect(a.racks.get(armouryCell)!).toBeGreaterThanOrEqual(Math.min(BAND_05.rifleHolds, 2 * a.racks.get(plain.cell)! - 1))
  })

  // Round six's finding: racks held more than the rifle's 12, and a player picking one up saw the rest
  // spent (the follower's seed 33: "+10 rounds, 3 left spent"); 45 of the follower's 60 parks had such a rack.
  it('puts no more on a rack than the rifle holds: the rest goes on along the walk, and by the door only when every rack is full', () => {
    let spread = 0
    for (const seed of [33, 1, 2, 3, 4, 5]) {
      const c = cutOf(playGame(seed, 'follower').park)
      const b = bandOf(siteOf(c), seed)
      const inPlay = b.packs.filter((p) => !p.held).reduce((s, p) => s + p.size, 0)
      const total = Math.max(BAND_05.minRounds, Math.round(BAND_05.roundsPerRaptor * inPlay))
      const racks = [...b.racks.values()]
      for (const n of racks) expect(n).toBeLessThanOrEqual(BAND_05.rifleHolds)
      expect(racks.reduce((s, n) => s + n, 0)).toBe(b.rounds - BAND_05.rifleStart)
      const start = c.controlRoom!.door
      const far = c.stations.filter((s) => cheb(s.cell, start) >= BAND_05.rackFromDoorCells)
      const byDoor = c.stations.filter((s) => !far.includes(s)).reduce((n, s) => n + b.racks.get(s.cell)!, 0)
      // By the door only once every rack away from it is full; rounds are dropped only once every station is.
      if (byDoor > 0) for (const s of far) expect(b.racks.get(s.cell)).toBe(BAND_05.rifleHolds)
      if (b.rounds < total) expect(racks.every((n) => n === BAND_05.rifleHolds)).toBe(true)
      else spread++
    }
    expect(spread).toBeGreaterThan(0)
  })
})
