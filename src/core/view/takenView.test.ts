/**
 * Regression (2026-12-26, playtest far-7's first death: "the picture of my last second stays frozen 1.5 s ... A plain dying: no picture of the
 * animal"): R385, he sees what takes him. What is held here is what he can see, whoever took him and wherever it stood: he is on his back on the ground,
 * the animal that did it is in the middle of his picture and near before it is black, in its own body and coat, and no gun is in his hand.
 */
import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView, HudView, TakenView } from '../../contract/view.ts'
import { WAKE } from '../data/breach.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { TAKEN } from '../data/taken.ts'
import { takenView } from './takenView.ts'

const animal = (key: string, asset: EntityView['asset'], x: number, z: number, more: Partial<EntityView> = {}): EntityView =>
  ({ key, asset, at: { x, y: 0, z }, facing: 0, clip: 'leap', clipTime: 0.2, scale: 1, length: null, tint: 'none', ...more })
const last = (yaw: number, entities: readonly EntityView[]): FirstPersonView => ({
  camera: { at: { x: 0, y: 1.65, z: 0 }, yaw, pitch: -0.1, fovDegrees: NIGHT_PRINT.fovDegrees, walked: 0, hitSecondsAgo: null },
  entities, lamps: [], lighting: 'breachNight', rain: true, hud: { reloads: 0 } as unknown as HudView, sounds: [], moments: [], glints: [], opening: null,
  hurt: { seconds: 20 },
  hands: { gun: 'revolver', drawn: 1, raised: 1, seconds: 5, reach: null } as unknown as NonNullable<FirstPersonView['hands']>,
})
/** It struck from +z; he lies thrown back to -z. */
const taken = (by: string, way: TakenView['way']): TakenView => ({ by, way, head: { x: 0, y: 0, z: -1 }, toFeet: 0, stands: 0 })

/** Where a point is in his picture: right and up of its middle, a share of half its width and height, and metres off; null behind him. */
function inPicture({ at, yaw, pitch }: FirstPersonView['camera'], p: { readonly x: number; readonly y: number; readonly z: number }): { readonly x: number; readonly y: number; readonly metres: number } | null {
  const d = { x: p.x - at.x, y: p.y - at.y, z: p.z - at.z }
  const ahead = { x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) }, right = { x: Math.cos(yaw), y: 0, z: -Math.sin(yaw) }
  const up = { x: right.y * ahead.z - right.z * ahead.y, y: right.z * ahead.x - right.x * ahead.z, z: right.x * ahead.y - right.y * ahead.x }
  const dot = (a: typeof d, b: typeof d): number => a.x * b.x + a.y * b.y + a.z * b.z
  const far = dot(d, ahead), half = Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)
  return far <= 0 ? null : { x: dot(d, right) / far / half / (16 / 9), y: dot(d, up) / far / half, metres: Math.hypot(d.x, d.y, d.z) }
}

describe('R385: he sees what takes him', () => {
  for (const [asset, way] of [['animal.velociraptor', 'pack'], ['animal.dilophosaurus', 'frill']] as const)
    for (const [from, yaw] of [['from in front', Math.PI], ['from behind', 0], ['from the side', Math.PI / 2]] as const)
      it(`${asset} ${from}: he lies on the ground, and its eye is in the middle of his picture and nearer than a metre and a half for a second`, () => {
        const it_ = animal('actor:4', asset, 0, 1.1, { traits: { build: {} } as never }), view = last(yaw, [it_, animal('actor:5', asset, 3, 2, { clip: 'run' })])
        let seen = 0
        for (let t = 0; t < WAKE.holdSeconds; t += 0.02) {
          const v = takenView(view, taken('actor:4', way), t), e = v.entities.find((x) => x.key === 'actor:4')!
          if (t > TAKEN.fall.seconds + TAKEN.fall.knockSeconds) expect(v.camera.at.y).toBeCloseTo(TAKEN.lies.eye, 5)
          expect(e.traits).toBe(it_.traits)
          const p = e.over === undefined ? null : inPicture(v.camera, e.over.eye)
          if (p !== null && Math.abs(p.x) < 0.5 && Math.abs(p.y) < 0.6 && p.metres < 1.5) seen += 0.02
        }
        expect(seen).toBeGreaterThan(1)
        const end = takenView(view, taken('actor:4', way), WAKE.holdSeconds - 0.01).entities.find((x) => x.key === 'actor:4')!.over!
        expect(end.gape).toBeGreaterThan(0.7)
      })

  it('a great one: he sees its face, then its foot over him, and it comes down on him', () => {
    for (const asset of ['animal.apex', 'animal.triceratops', 'animal.stegosaurus', 'animal.diplodocus'] as const) {
      const view = last(Math.PI, [animal('headline', asset, 0, 4)])
      const at = (t: number) => { const v = takenView(view, taken('headline', 'great'), t); return { v, over: v.entities[0]!.over! } }
      const face = at(0.8), high = at(1.5), down = at(WAKE.holdSeconds)
      const p = inPicture(face.v.camera, face.over.eye)!
      expect(Math.abs(p.x) + Math.abs(p.y)).toBeLessThan(0.6)
      const sole = high.over.foot!
      expect(sole.up).toBeGreaterThan(1)
      expect(inPicture(high.v.camera, { ...sole.at, y: sole.at.y + sole.up })!.metres).toBeLessThan(2.5)
      expect(down.over.foot!.up).toBe(0)
      expect(Math.hypot(down.over.foot!.at.x - down.v.camera.at.x, down.over.foot!.at.z - down.v.camera.at.z)).toBeLessThan(0.3)
    }
  })

  it('no blood is on his eye, no gun in his hand, and nobody else runs on where it stands', () => {
    const v = takenView(last(Math.PI, [animal('actor:4', 'animal.velociraptor', 0, 1.1), animal('actor:5', 'animal.velociraptor', 3, 2, { clip: 'run' })]), taken('actor:4', 'pack'), 1)
    expect(v.hurt).toBeUndefined()
    expect(v.hands).toMatchObject({ drawn: 0, raised: 0 })
    expect(v.entities[1]!.clip).toBe('idle')
  })

  it('begins where he stood and looked: the blow moves his eye, and nothing before it', () => {
    const view = last(0.7, [animal('actor:4', 'animal.velociraptor', 0, 1.1)]), v = takenView(view, taken('actor:4', 'pack'), 0)
    expect(v.camera).toMatchObject({ at: view.camera.at, yaw: 0.7, pitch: -0.1 })
  })
})
