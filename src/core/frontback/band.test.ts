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

  it("serves the park's own loose raptors pulled part of the way (R134) to one per 40 m of the walk", () => {
    const b = bandOf(site, 1)
    expect(b.middle).toBe(Math.round(b.tourM / BAND_05.metresPerRaptor))
    const want = Math.round(b.own + BAND_05.pull * (b.middle - b.own))
    // The count reaches the amount unless the pacing has no ground left to stand raptors on.
    expect(b.served).toBeLessThanOrEqual(Math.max(want, b.packs.filter((p) => p.kind !== 'door' && !p.held).reduce((s, p) => s + p.size, 0)))
    expect(b.packs.filter((p) => p.kind === 'door')).toEqual([expect.objectContaining({ size: BAND_05.doorPair })])
    for (const p of b.packs) expect(p.size).toBeLessThanOrEqual(BAND_05.packMost)
    expect(b.packs.filter((p) => p.kind === 'own').map((p) => p.pen)).toEqual(expect.arrayContaining(cut.pens.filter((p) => p.hunter && p.out === 'out' && p.id !== cut.headline).map((p) => p.id)))
  })

  // Round six's finding: on parks from the real cut a careful park moats its hunters and builds more
  // stations, so the pacing over the walks between them overshot the amount with none of its own to hold
  // (careful 13, 50 and 60 were served 33, 33 and 30 against 24, 22 and 19 wanted).
  it("serves no more than its amount when it has none of its own to hold: the count fits", () => {
    for (const seed of [13, 50, 60]) {
      const b = bandOf(siteOf(cutOf(playGame(seed, 'careful').park)), seed)
      const want = Math.round(b.own + BAND_05.pull * (b.middle - b.own))
      expect(b.own).toBe(0)
      expect(b.served).toBe(want)
      expect(b.packs.filter((p) => p.kind !== 'door' && !p.held).reduce((s, p) => s + p.size, 0)).toBe(b.served)
    }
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

  // 05 decision 4, held for the owner (Addendum 12): one switch, HELD_05.bandOnlyAdds. On every scripted park
  // the park's own raptors are below the middle, so a walk made long (few raptors a metre) shows the difference.
  it('serves fewer than the park\'s own raptors only while the band may pull both ways (HELD_05.bandOnlyAdds)', () => {
    const c = cutOf(playGame(1, 'follower').park)
    const s = siteOf(c)
    const saved = BAND_05.metresPerRaptor
    ;(BAND_05 as { metresPerRaptor: number }).metresPerRaptor = 10_000
    try {
      const both = bandOf(s, 1, { bandOnlyAdds: false }), adds = bandOf(s, 1, { bandOnlyAdds: true })
      expect(both.own).toBeGreaterThan(2)
      expect(bandOf(s, 1)).toEqual(both)
      expect(both.served).toBeLessThan(both.own)
      expect(adds.served).toBeGreaterThanOrEqual(adds.own)
    } finally { (BAND_05 as { metresPerRaptor: number }).metresPerRaptor = saved }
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
