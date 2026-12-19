import { describe, expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { act, type Action } from './actions.ts'
import { cutOf, type CutPark } from './cut.ts'
import { N, cellOf, isLane, isPath, newFbPark, type FbPark } from './park.ts'
import { playGame } from './play.ts'
import { bandOf, siteOf } from './band.ts'
import { morningAfter } from './morning.ts'

/**
 * A hand-made park on a flat site in the headline's round, with every row of 05 section 5 in it:
 * a raptor (renamed Tansy) and a dilophosaurus facing one spot across the path, a moated
 * tyrannosaur whose spot is two cells off (a tower of hunters on the raptor's platform), an electric gallimimus, a yard by
 * the dilophosaurus's back, a station certified as an armoury with its door on the lane, a control
 * room and a shelter.
 */
function handMade(): FbPark {
  const flat: Terrain[] = Array.from({ length: N }, () => 'open')
  let p: FbPark = { ...newFbPark(1, flat), round: 4, cashM: 999 }
  const ok = (a: Action): void => {
    const o = act(p, a)
    if (!o.ok) throw new Error(`refused ${JSON.stringify(a)}: ${JSON.stringify(o.refusal)}`)
    p = o.park
  }
  ok({ type: 'pen', species: 'velociraptor', corner: cellOf(7, 8), turn: 'east', fence: 'wire' })
  ok({ type: 'pen', species: 'dilophosaurus', corner: cellOf(11, 8), turn: 'west', fence: 'wire' })
  ok({ type: 'pen', species: 'tyrannosaurus', corner: cellOf(8, 2), turn: 'south', fence: 'moat' })
  ok({ type: 'pen', species: 'gallimimus', corner: cellOf(1, 12), turn: 'east', fence: 'electric' })
  // R148: the raptor's platform upgraded to a themed tower on the three hunters.
  ok({ type: 'tower', id: p.pens[0]!.id })
  ok({ type: 'building', kind: 'yard', corner: cellOf(16, 9), turn: 'south' })
  ok({ type: 'building', kind: 'station', corner: cellOf(16, 13), turn: 'west' })
  ok({ type: 'building', kind: 'control', corner: cellOf(20, 16), turn: 'west' })
  ok({ type: 'building', kind: 'shelter', corner: cellOf(1, 1), turn: 'east' })
  ok({ type: 'certify', id: p.buildings.find((b) => b.kind === 'station')!.id, weapons: 3 })
  ok({ type: 'rename', id: p.pens[0]!.id, name: 'Tansy' })
  return p
}

const pen = (cut: CutPark, species: string) => cut.pens.find((p) => p.species === species)!

describe("the hand-over at the cut carries 05 section 5's rows", () => {
  const park = handMade()
  const cut = cutOf(park)

  it('guest path: the lit way, every cell of it, the visitor center door first', () => {
    expect(cut.path[0]).toBe(cut.visitorCenterDoor)
    expect(cut.path.length).toBe(park.kind.filter(isPath).length)
    for (const p of cut.pens.filter((x) => x.seen)) expect(cut.path).toContain(p.front)
  })

  it('keeper lane: the dark way, apart from the path but at an underpass, past the back gates it reaches', () => {
    expect(cut.lane.length).toBe(park.kind.filter(isLane).length)
    const both = cut.lane.filter((c) => cut.path.includes(c))
    for (const c of both) expect(isPath(park.kind[c]!) && isLane(park.kind[c]!)).toBe(true)
    for (const p of cut.pens.filter((x) => x.kept)) expect(cut.lane).toContain(p.back)
  })

  it('a pen: its two job places, its animal and count, the name the player gave or the game gave, and the headline', () => {
    const raptor = pen(cut, 'velociraptor'), dilo = pen(cut, 'dilophosaurus')
    expect(raptor).toMatchObject({ name: 'Tansy', named: true, count: 6, packs: 2, hunter: true, large: false })
    expect(dilo).toMatchObject({ named: false, count: 3, packs: 1 })
    expect(pen(cut, 'gallimimus')).toMatchObject({ count: 1, packs: 0, hunter: false })
    for (const p of cut.pens) {
      expect(p.front).toBeGreaterThanOrEqual(0)
      expect(p.back).toBeGreaterThanOrEqual(0)
      expect(p.cells).not.toContain(p.front)
      expect(p.cells).not.toContain(p.back)
    }
    expect(cut.headline).toBe(pen(cut, 'tyrannosaurus').id)
  })

  it('a viewing spot: where guests stood, and which hunters it showed', () => {
    const raptor = pen(cut, 'velociraptor'), dilo = pen(cut, 'dilophosaurus'), rex = pen(cut, 'tyrannosaurus'), galli = pen(cut, 'gallimimus')
    expect(raptor.front).toBe(dilo.front)
    expect(cut.spots).toEqual(expect.arrayContaining([
      { cell: raptor.front, pens: [raptor.id, dilo.id], hunters: [raptor.id, dilo.id] },
      { cell: rex.front, pens: [rex.id], hunters: [rex.id] },
      { cell: galli.front, pens: [galli.id], hunters: [] },
    ]))
  })

  it('a scene: its mark and the pens in it, and the tower that shows it (R148)', () => {
    expect(cut.scenes).toEqual([{ tag: 'hunter', pens: [pen(cut, 'velociraptor').id, pen(cut, 'dilophosaurus').id, pen(cut, 'tyrannosaurus').id] }])
    expect(cut.pens.map((p) => [p.species, p.tower])).toEqual([['velociraptor', 3], ['dilophosaurus', null], ['tyrannosaurus', null], ['gallimimus', null]])
  })

  it('keeper yard and lab: a job place at the door, and the back gates its keepers reach', () => {
    const yard = park.buildings.find((b) => b.kind === 'yard')!
    const dilo = pen(cut, 'dilophosaurus')
    expect(cut.yards).toEqual([{ building: yard.id, door: cut.buildings.find((b) => b.id === yard.id)!.door, backs: [{ pen: dilo.id, cell: dilo.back, steps: expect.any(Number) }] }])
    expect(cut.lane).toContain(cut.labDoor)
  })

  it('fence: who is out as the night must read it (electric open, a moat held all night, wire against strength)', () => {
    expect(pen(cut, 'gallimimus').out).toBe('out')
    expect(pen(cut, 'tyrannosaurus').out).toBe('held')
    expect(pen(cut, 'velociraptor').out).toBe('out')
    // A dilophosaurus is as strong as wire and does not get out on a tie: the night's seed decides.
    expect(pen(cut, 'dilophosaurus').out).toBe('tie')
    // A pen broken in an earlier night is out, whatever its fence.
    expect(cutOf({ ...park, broken: [pen(cut, 'tyrannosaurus').id] }).pens.find((p) => p.species === 'tyrannosaurus')!.out).toBe('out')
  })

  it("answers gameplay's 16:55Z: a pen that broke out by day reaches the night by its fence, with the day's answer on record", () => {
    const rex = pen(cut, 'tyrannosaurus')
    const stunned = cutOf({ ...park, breakouts: [{ day: 3, round: 4, pen: rex.id, team: -1, rounds: 'stun', steps: 4, billM: 1 }] })
    expect(stunned.pens.find((p) => p.id === rex.id)).toMatchObject({ out: 'held', breakouts: [{ day: 3, answer: 'stun' }] })
  })

  it('station and armoury: the one the player built, its door and night cell, the armoury and its weapons, hidden off the path', () => {
    const b = park.buildings.find((x) => x.kind === 'station')!
    expect(cut.stations).toEqual([{ building: b.id, cell: expect.any(Number), door: cut.buildings.find((x) => x.id === b.id)!.door, armoury: true, weapons: 3, hidden: true }])
    const [s] = cut.stations
    expect(cutOf(park).buildings.find((x) => x.id === b.id)!.cells).toContain(s!.cell)
  })

  it('control room and staff shelter: the room the player sat in, and the way out', () => {
    const control = park.buildings.find((b) => b.kind === 'control')!
    const shelter = park.buildings.find((b) => b.kind === 'shelter')!
    expect(cut.controlRoom).toMatchObject({ building: control.id, door: cut.buildings.find((b) => b.id === control.id)!.door })
    expect(cut.buildings.find((b) => b.id === control.id)!.occupied).toBe(true)
    expect(cut.shelter).toMatchObject({ building: shelter.id, door: cut.buildings.find((b) => b.id === shelter.id)!.door })
  })

  it('is plain data a save can carry', () => {
    expect(JSON.parse(JSON.stringify(cut))).toEqual(cut)
  })
})

describe("a pen's name from the day to the night and the morning (05 section 5; the owner: \"if players want to name their dinosaurs, we should let them do that\")", () => {
  it('a pen renamed by day carries its name into the cut, onto its jobs, and back into the morning\'s park', () => {
    const at = playGame(1, 'follower').park
    // The pen of the band's first job at a pen (the jobs' places do not depend on the night's seed).
    const pen = at.pens.find((p) => p.id === bandOf(siteOf(cutOf(at)), 1).jobs.find((j) => j.pen !== null)!.pen)!
    const out = act({ ...at, attack: null }, { type: 'rename', id: pen.id, name: 'Clever' })
    if (!out.ok) throw new Error(JSON.stringify(out.refusal))
    const renamed = { ...out.park, attack: at.attack }
    const cut = cutOf(renamed)
    expect(cut.pens.find((p) => p.id === pen.id)).toMatchObject({ name: 'Clever', named: true })
    expect(cut.pens.filter((p) => p.id !== pen.id).every((p) => !p.named)).toBe(true)
    // The band names a job at its pen by the pen's name (the board's lamp stands under it).
    const site = siteOf(cut)
    const jobs = bandOf(site, 1).jobs.filter((j) => j.pen === pen.id)
    expect(jobs.length).toBeGreaterThan(0)
    for (const j of jobs) expect(j.name.startsWith('Clever')).toBe(true)
    const morning = morningAfter(renamed, { ending: 'escape', broken: [pen.id], fallen: [] })
    expect(cutOf(morning).pens.find((p) => p.id === pen.id)).toMatchObject({ name: 'Clever', named: true, broken: true })
    expect(JSON.parse(JSON.stringify(morning.pens)).find((p: { id: number }) => p.id === pen.id)).toMatchObject({ name: 'Clever', named: true })
  })
})

describe('what the cut adds (05 rule 12: stations only to a park that built none)', () => {
  it('adds none to a park with a station of its own, and some to one with none, each marked as the cut\'s', () => {
    const park = playGame(1, 'follower').park
    const built = park.buildings.filter((b) => b.kind === 'station').length
    expect(built).toBeGreaterThan(0)
    expect(cutOf(park).stations.map((s) => s.building !== null)).toEqual(Array.from({ length: built }, () => true))
    const none = { ...park, buildings: park.buildings.filter((b) => b.kind !== 'station') }
    const added = cutOf(none).stations
    expect(added.length).toBeGreaterThan(0)
    for (const s of added) expect(s).toMatchObject({ building: null, armoury: false, weapons: 0 })
  })
})
