/** R429: what goes on over him while he looks out of a pen's hatch by day: who comes, how near, how soon, and what is seen and heard of it. */
import { describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import { SEAT } from '../../core/areas/frontSeat.ts'
import type { PenWays } from '../../core/areas/hatches.ts'
import { cellOf, type FbPen } from '../../core/frontback/park.ts'
import type { Walker } from '../builder/crowd.ts'
import type { AnimalPose } from '../builder/roam.ts'
import { createAtLid, heardUnder } from './atLid.ts'

const pen = (species: SpeciesId, more: Partial<FbPen> = {}): FbPen => ({ id: 3, species, corner: cellOf(5, 8), turn: 'south', fence: 'electric', name: 'Juniper', ...more }) as unknown as FbPen
/** Its hatch by the east fence, as the night has it. */
const WAYS: PenWays = { pen: 3, hatch: { x: 209, z: 235 }, gate: { x: 216, z: 235 }, out: { x: 1, z: 0 }, bed: { x: 206, z: 243 } }
const DAY: AnimalPose = { x: 140, z: 215, facing: 1, clip: 'eat', held: false }
interface Seen { readonly t: number; readonly pose: AnimalPose; readonly far: number; readonly heard: readonly string[]; readonly knocks: number }
/** So many of his seconds under the lid, its own day going on at the far end of its pen. */
function under(p: FbPen, seconds: number, own: AnimalPose = DAY, at = createAtLid()): Seen[] {
  return Array.from({ length: seconds * 30 }, (_, i) => {
    const poses = new Map([['pen:3:animal', own]]), { heard, knocks } = at.frame(poses, p, WAYS, SEAT.pace / 30), pose = poses.get('pen:3:animal')!
    return { t: i / 30, pose, far: Math.hypot(pose.x - WAYS.hatch.x, pose.z - WAYS.hatch.z), heard: heard.map((c) => c.sound), knocks }
  })
}

describe('under the lid', () => {
  it('a grazer is beside him within some ten seconds, eats there, and is heard to walk and to chew', () => {
    for (const species of ['triceratops', 'stegosaurus', 'gallimimus'] as const) {
      const seen = under(pen(species), 14), there = seen.find((s) => s.pose.clip === 'eat' && s.far < 6)
      expect(there?.t, species).toBeLessThan(11)
      expect(Math.min(...seen.map((s) => s.far)), `${species} does not stand on him`).toBeGreaterThan(2)
      expect(new Set(seen.flatMap((s) => s.heard))).toEqual(new Set(['animal.step', 'animal.feed', ...(species === 'gallimimus' ? [] : ['animal.overhead'])]))
    }
  })

  it('the longest goes right over him within about half a minute, and does not stop on him', () => {
    const seen = under(pen('diplodocus'), 40), over = seen.filter((s) => s.far < 1)
    expect(over[0]!.t).toBeGreaterThan(10)
    expect(over[0]!.t).toBeLessThan(32)
    expect(over.every((s) => s.pose.clip === 'walk')).toBe(true)
  })

  it('a hunter finds him, puts its nose to the gap, and that is all it does; then it goes, and comes again', () => {
    for (const [species, nose] of [['velociraptor', 1.4], ['dilophosaurus', 2.7], ['tyrannosaurus', 5.1]] as const) {
      const seen = under(pen(species), 130), at = seen.filter((s) => s.pose.clip === 'sniff')
      expect(at[0]!.t, species).toBeLessThan(22)
      expect(at[0]!.far - nose, `${species}: its nose at the rim`).toBeCloseTo(1.05, 1)
      // It faces him.
      const { pose } = at.at(-1)!
      expect(Math.cos(pose.facing - Math.atan2(WAYS.hatch.x - pose.x, WAYS.hatch.z - pose.z))).toBeGreaterThan(0.99)
      expect(Math.min(...seen.map((s) => s.far))).toBeGreaterThan(nose + 1)
      const comes = at.filter((s, i) => i === 0 || s.t - at[i - 1]!.t > 1).length
      expect(comes).toBeGreaterThan(1)
      expect(at.some((s) => s.knocks === 1)).toBe(true)
      expect(at.flatMap((s) => s.heard)).toContain('animal.sniff')
    }
  })

  it('one that knows him since the night comes to him too, whatever it eats; one that sleeps is let sleep', () => {
    expect(under(pen('triceratops', { knows: true } as never), 30).flatMap((s) => s.heard)).toContain('animal.snort')
    const sleeps = { ...DAY, clip: 'stunHold' as const }
    expect(under(pen('triceratops'), 30, sleeps).every((s) => s.pose === sleeps)).toBe(true)
  })

  it('goes at no more than a brisk walk, and never jumps, once he looks', () => {
    for (const species of ['triceratops', 'tyrannosaurus', 'velociraptor', 'diplodocus'] as const) {
      const seen = under(pen(species), 80)
      for (let i = 1; i < seen.length; i++) expect(Math.hypot(seen[i]!.pose.x - seen[i - 1]!.pose.x, seen[i]!.pose.z - seen[i - 1]!.pose.z) * 30, `${species} at ${seen[i]!.t}`).toBeLessThan(3)
    }
  })

  it('the people at the rail look at the animal wherever it is, one child sees him and waves, and whoever goes by goes by', () => {
    const at = createAtLid(), rail: Walker[] = [0, 1, 2, 3].map((i) => ({ x: 222, z: 205 + i * 6, facing: 9, variant: i, clip: 'idle' })), walks: Walker = { x: 224, z: 230, facing: 9, variant: 0 }, away: Walker = { x: 400, z: 400, facing: 9, variant: 0, clip: 'idle' }
    let waved = 0
    for (let i = 0; i < 30 * 30; i++) {
      const poses = new Map([['pen:3:animal', DAY]])
      at.frame(poses, pen('triceratops'), WAYS, SEAT.pace / 30)
      const all = at.people([...rail, walks, away]), it_ = poses.get('pen:3:animal')!, small = all.filter((w) => w.size !== undefined)
      expect(all.slice(4)).toEqual([walks, away])
      expect(small.length).toBeLessThan(2)
      for (const w of all.slice(0, 4)) if (w.size === undefined) expect(w.facing).toBeCloseTo(Math.atan2(it_.x - w.x, it_.z - w.z), 6)
      if (small[0]?.clip === 'wave') { waved++; expect(small[0].facing).toBeCloseTo(Math.atan2(WAYS.hatch.x - small[0].x, WAYS.hatch.z - small[0].z), 6) }
    }
    expect(waved).toBeGreaterThan(30)
    expect(waved).toBeLessThan(30 * 8)
  })

  it('is heard from the side it is on by the way he looks, and the louder the nearer', () => {
    const eye = { x: 100, z: 100 }, view = { x: 2100, z: 900 }, c = (x: number, z: number) => ({ sound: 'animal.step' as const, at: { x, y: 0, z }, volume: 0.5 })
    // Looking along +Z, what stands at +X is on his left hand.
    expect(heardUnder(c(110, 100), eye, 0, view, 40).at!.x).toBeLessThan(view.x - 20)
    expect(heardUnder(c(110, 100), eye, Math.PI, view, 40).at!.x).toBeGreaterThan(view.x + 20)
    expect(heardUnder(c(100, 130), eye, 0, view, 40).at!.x).toBeCloseTo(view.x, 6)
    expect(heardUnder(c(102, 100), eye, 0, view, 40).volume).toBeGreaterThan(2 * heardUnder(c(120, 100), eye, 0, view, 40).volume)
  })
})
