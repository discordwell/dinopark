/** What is seen of the children at what he set for them (R439): on the seat and not beside it, and nothing goes to and fro with nobody on it. */
import { beforeAll, expect, it } from 'vitest'
import { Box3, Vector3, type Object3D } from 'three'
import personGuest from '../../assets/looks/brochure/assets/person.guest.ts'
import { gardenAssets, gardenPiece } from '../../assets/looks/brochure/garden/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { PlayKind } from '../../core/data/scenery.ts'
import { act } from '../../core/frontback/actions.ts'
import { cellOf, newFbPark, penEnds, type FbPark, type FbPiece } from '../../core/frontback/park.ts'
import { middleOf, spotAt } from '../../core/frontback/pieces.ts'
import { enters } from '../../core/running/guests.ts'
import type { Party, Run } from '../../core/running/state.ts'
import { startRun } from '../../core/running/step.ts'
import { fromAfar } from '../builder/gardenLayer.ts'
import { partsOf, swayKey, type PlayNow } from '../builder/playParts.ts'
import { createPeople } from './people.ts'
import { guestScale } from '../../assets/looks/brochure/guests.ts'

let bare: Run, home: number, pen: number
beforeAll(() => {
  const built = act({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 50 }, { type: 'pen', species: 'gallimimus', corner: cellOf(12, 8), turn: 'south', fence: 'wire' })
  if (!built.ok) throw new Error(built.refusal.code)
  bare = startRun({ seed: 1, endsAt: 3, park: built.park })
  home = penEnds(built.park.pens[0]!).front
  pen = built.park.pens[0]!.id
})
/** A piece on the open ground by the pen's rail, and so many families, each of them with these places on it. */
function at(kind: PlayKind, families: readonly (readonly number[])[], more = 0): { readonly run: Run; readonly piece: FbPiece; readonly parties: readonly Party[] } {
  const run = structuredClone(bare), piece: FbPiece = { id: 77, kind, spot: spotAt(70, 60), turn: 'east', look: 0, ink: 2, day: 0 }
  run.park = { ...run.park, decor: [piece] } as FbPark
  for (let id = 900; id < 900 + more; id++) { const p = enters(run, { id, size: 3, home, came: pen, wants: 1, legs: 40 }); p.doing = 'look'; p.slot = id - 900 }
  const parties = families.map((places, id) => {
    const p = enters(run, { id, size: 2 + places.length, home, came: pen, wants: 1, legs: 40 })
    p.doing = 'rest'
    p.seat = piece.id
    p.play = { out: run.tick - 60, from: run.tick - 30, to: run.tick + 40, places }
    return p
  })
  return { run, piece, parties }
}
type Seen = ReturnType<ReturnType<typeof createPeople>['frame']>
/** So many frames of a tenth of a second at this height of the view. */
function watch(run: Run, half: number, each: (now: Seen, play: PlayNow) => void, frames = 60): void {
  const people = createPeople()
  for (let i = 0; i < frames; i++) { const now = people.frame(run, 0, 0.05, undefined, undefined, false, half); if (i > 25) each(now, now.play) }
}
/** Where a hip is, over the feet it stands on, of a child of this size at this lean. */
const hip = (w: Seen['guests'][number], size: number): { x: number; y: number; z: number } => { const h = 0.7 * size * w.size!, a = w.tilt ?? 0; return { x: w.x - Math.sin(w.facing) * h * Math.sin(a), y: w.y! + h * Math.cos(a), z: w.z - Math.cos(w.facing) * h * Math.sin(a) } }

for (const half of [24, 60, 110]) it(`a child sits on the seat of the swing wherever that is just now, looked at from ${half} metres`, () => {
  const { run, piece } = at('swing', [[0], [1]]), size = guestScale(half)
  let farthest = 0
  watch(run, half, ({ guests }, play) => {
    const seats = partsOf(fromAfar(gardenPiece('garden', piece, () => undefined, null), half), play.sways), kids = guests.filter((g) => g.clip === 'hold')
    expect(kids).toHaveLength(2)
    for (const s of seats) {
      // The seat's own board, at the end of its ropes.
      const down = 2.62 * s.scale, a = s.tilt!, board = { x: s.at.x + Math.sin(s.facing) * down * Math.sin(a), y: s.at.y - down * Math.cos(a), z: s.at.z + Math.cos(s.facing) * down * Math.sin(a) }
      const near = Math.min(...kids.map((k) => { const h = hip(k, size); return Math.hypot(h.x - board.x, h.y - board.y, h.z - board.z) }))
      expect(near).toBeLessThan(0.12)
      farthest = Math.max(farthest, Math.abs(a))
    }
  })
  expect(farthest).toBeGreaterThan(0.2)
})

it('goes higher the longer the child is on it, and hangs still once it is off', () => {
  const { run, piece, parties } = at('swing', [[0]]), key = swayKey(middleOf(piece)), widest = (from: number, to: number): number => {
    parties[0]!.play = { ...parties[0]!.play!, from: run.tick - from, to: run.tick + to }
    let most = 0
    watch(run, 40, (_, play) => { most = Math.max(most, Math.abs(play.sways.get(key)?.[0] ?? 0)); expect(play.sways.get(key)?.[1] ?? 0).toBe(0) }, 90)
    return most
  }
  const [early, middle, late] = [widest(8, 62), widest(30, 40), widest(55, 15)]
  expect(middle).toBeGreaterThan(early * 1.5)
  expect(late).toBeGreaterThan(middle * 1.3)
  expect(widest(80, -10)).toBe(0)
})

it('a see-saw goes with two on it; one alone sits at its low end and waits', () => {
  const key = (p: FbPiece): string => swayKey(middleOf(p)), both = at('seesaw', [[0], [1]]), one = at('seesaw', [[1]]), seen = new Set<number>(), stays = new Set<number>()
  watch(both.run, 40, (_, play) => seen.add(play.sways.get(key(both.piece))![0]!))
  watch(one.run, 40, ({ guests }, play) => { stays.add(play.sways.get(key(one.piece))![0]!); expect(guests.filter((g) => g.clip === 'sit' && g.size !== undefined)).toHaveLength(1) })
  expect(Math.max(...seen)).toBeGreaterThan(0.2)
  expect(Math.min(...seen)).toBeLessThan(-0.2)
  expect([...stays]).toEqual([-0.27])
})

it('is as large as it is listed, by day and by night, and a guest sits the same whatever he did before', () => {
  const defs = gardenAssets(new Map()).filter((d) => /swing|seesaw|sandpit|coats/.test(d.name)), size = new Vector3(), corner = (g: Object3D): readonly number[] => { g.updateMatrixWorld(true); const out: number[] = []; g.traverse((o) => out.push(...o.matrixWorld.elements)); return out }
  expect(defs).toHaveLength(6)
  for (const look of ['builder', 'breach'] as const) for (const d of defs) {
    const box = new Box3().setFromObject(d.make(32, look).root, true)
    box.getSize(size).toArray().forEach((v, i) => expect(v, `${d.name} ${look} ${i}`).toBeLessThanOrEqual(assetSpec(d.name).size[i]! + 0.005))
    if (/swing$|seesaw$|sandpit$/.test(d.name)) expect(Math.abs(box.min.y), d.name).toBeLessThan(0.3)
  }
  const guest = personGuest.make(3, 'builder')
  for (const clip of ['sit', 'hold'] as const) { guest.setPose(clip, 0.7); const was = corner(guest.root); guest.setPose('flee', 0.2); guest.setPose('panic', 0.3); guest.setPose(clip, 0.7); expect(corner(guest.root)).toEqual(was) }
})

it('has the child on it in a full zoo too, where a party is drawn as one figure', () => {
  const { run } = at('swing', [[0, 1]], 400)
  watch(run, 40, ({ guests }) => expect(guests.filter((g) => g.clip === 'hold')).toHaveLength(2))
})
