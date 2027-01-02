/**
 * The night's animals (actors.ts, docs/art/looks/brochure.md "### Night life"): each animal looking
 * at you shows its own pair at its own head, a neighbour that is not looking shows none, and one
 * warning you is drawn back from the lens while the rules keep its place.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { Box3, Vector3, type Color, type Material, type Mesh, type MeshBasicMaterial, type ShaderMaterial } from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView, Glint } from '../../contract/view.ts'
import { AMMO } from '../../core/data/breach.ts'
import { EYES, FALLEN, FAR_SHAPES, GIVE_WAY, GUARD_SCENE, HIT_READ, HOLD, HURT_GAIT, NIGHT_PRINT, NOTICE, RISE, TURNED_READ, WITNESS } from '../../core/data/look.ts'
import type { GuardScene } from '../../contract/view.ts'
import { riseAdvance, saveBeats, windUp } from '../../assets/looks/brochure/index.ts'
import { SAVE, SCENE_HOLD } from '../../core/data/breach.ts'
import { guardSceneOf, saveDownAt } from '../../core/guardScene.ts'
import { memberId } from '../../core/ids.ts'
import { stunBeats } from '../../assets/looks/brochure/stun.ts'
import type { HorrorLook } from '../horror/look.ts'
import { createActors, fallen, farFlash, spoorStills, stanceOf } from './actors.ts'
import { cellAt, penId } from '../../core/ids.ts'

const made: AssetInstance[] = []
afterEach(() => made.splice(0).forEach((a) => a.dispose()))

const animal = (key: string, asset: AssetName, x: number, z: number, facing: number, clip: EntityView['clip']): EntityView =>
  ({ key, asset, at: { x, y: 0, z }, facing, clip, clipTime: 1.14, scale: 1, length: null, tint: 'none' })
const view = (glints: readonly Glint[]): FirstPersonView =>
  ({ camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null }, entities: [], lamps: [], lighting: 'breachNight', rain: false, hud: {} as FirstPersonView['hud'], sounds: [], moments: [], glints, opening: null })

/** Places and poses an entity as the entity layer does, then hands it to the actors. */
function place(actors: ReturnType<typeof createActors>, e: EntityView): AssetInstance {
  const a = getAsset(e.asset, assetSpec(e.asset).size, 0, 'breach')
  made.push(a)
  a.root.position.set(e.at.x, e.at.y, e.at.z)
  a.root.rotation.set(0, e.facing, 0)
  if (e.clip) a.setPose(e.clip, e.clipTime)
  actors.placed(e, a)
  return a
}

describe('the night animals', () => {
  // home/one-night, 2026-12-22: a pair on its round was drawn in its day's body, blue and orange, under every lamp it walked by: a prowling
  // animal's drawing ends before the look of horror was handed it, and only one that came at you wore its own.
  it('hands the look every animal, whatever it is doing', () => {
    const drawn: string[] = []
    const look = { begin: () => {}, struck: () => true, person: () => {}, animal: (e: EntityView) => void drawn.push(e.key) } as unknown as HorrorLook
    const actors = createActors([], look)
    const does = ['walks', 'goes', 'listens', 'looks', 'sniffs', 'calls', 'eats', 'sleeps', 'guards', 'comes'] as const
    actors.begin({ ...view([]), prowls: Object.fromEntries(does.map((d, i) => [`actor:${i}`, d])) }, 0)
    does.forEach((_, i) => place(actors, animal(`actor:${i}`, 'animal.velociraptor', i * 2, 12, 0, 'walk')))
    place(actors, animal('actor:20', 'animal.stegosaurus', -9, 14, 0, 'idle'))
    expect(drawn.sort()).toEqual([...does.map((_, i) => `actor:${i}`), 'actor:20'].sort())
  })

  it('reads each pair from its own head, so two neighbours cannot trade eyes', () => {
    const actors = createActors()
    // Two raptors side by side 10 m ahead (+Z), both facing you; only the right one has noticed you and warns.
    const left = animal('actor:0', 'animal.velociraptor', -0.8, 10, Math.PI, 'idle')
    const right = animal('actor:1', 'animal.velociraptor', 0.8, 10, Math.PI, 'warn')
    actors.begin(view([{ key: 'actor:1', kind: 'marked' }]), 0)
    place(actors, left)
    place(actors, right)
    const [still, warning, ...rest] = actors.pairs()
    expect(rest).toEqual([])
    expect(still).toMatchObject({ still: true, marked: false })
    expect(warning).toMatchObject({ marked: false })
    expect(warning!.still).toBeUndefined()
    // Both eyes at the right raptor's head: right of the middle, at a raptor's head height, level.
    for (const eye of [warning!.left, warning!.right]) {
      expect(eye.x).toBeGreaterThan(0.3)
      expect(eye.y).toBeGreaterThan(1.2)
    }
    for (const eye of [still!.left, still!.right]) expect(eye.x).toBeLessThan(-0.3)
    expect(Math.abs(warning!.left.y - warning!.right.y)).toBeLessThan(0.05)
  })

  // 05 rule 4 ("eyes show at 48 m"; the player counts pairs of eyes against the brass in the rifle): asleep or feeding a
  // raptor facing you shows a dim pair, risen and warning teal, coming amber; turned away, past 48 m or a compy, none.
  it('shows each raptor facing you within 48 m one pair: still feeding, teal risen, amber coming; compies none', () => {
    const tone = (asset: AssetName, clip: EntityView['clip'], kind: Glint['kind'] | undefined, z = 30, facing = Math.PI) => {
      const actors = createActors()
      actors.begin(view(kind ? [{ key: 'actor:0', kind }] : []), 0)
      place(actors, animal('actor:0', asset, 0, z, facing, clip))
      const [pair, ...rest] = actors.pairs()
      expect(rest).toEqual([])
      return pair === undefined ? 'none' : pair.still ? 'still' : pair.marked ? 'coming' : 'look'
    }
    expect(tone('animal.velociraptor', 'eat', undefined)).toBe('still')
    expect(tone('animal.dilophosaurus', 'idle', undefined, 47)).toBe('still')
    expect(tone('animal.velociraptor', 'idle', 'look')).toBe('look')
    expect(tone('animal.velociraptor', 'warn', 'marked')).toBe('look')
    expect(tone('animal.velociraptor', 'walk', 'marked')).toBe('coming')
    expect(tone('animal.velociraptor', 'attack', 'marked')).toBe('coming')
    expect(tone('animal.velociraptor', 'eat', undefined, 49)).toBe('none')
    expect(tone('animal.velociraptor', 'eat', undefined, 30, 0)).toBe('none')
    expect(tone('animal.velociraptor', 'death', undefined, 10)).toBe('none')
    // Stranger J (round six): "at 40 m small feeders look like raptors; I fired three rounds at feeders". Compies are
    // dressing now (05 section 10): no pair of theirs is counted as a raptor's, coming or not.
    expect(tone('animal.compy', 'eat', undefined, 15)).toBe('none')
    expect(tone('animal.compy', 'run', 'marked', 15)).toBe('none')
    expect(tone('animal.gallimimus', 'warn', 'marked', 15)).toBe('none')
    // A large one keeps its warning and its charge (05 rules 8 and 9), and has no still pair.
    expect(tone('animal.triceratops', 'warn', 'marked', 20)).toBe('look')
    expect(tone('animal.triceratops', 'charge', 'marked', 20)).toBe('coming')
    expect(tone('animal.triceratops', 'walk', undefined, 20)).toBe('none')
  })

  it('draws a warning animal back from the lens close in, and leaves one far off and one turned away where the rules stand them', () => {
    const actors = createActors()
    actors.begin(view([]), 0)
    const near = place(actors, animal('actor:0', 'animal.dilophosaurus', 0, 3, Math.PI, 'warn'))
    expect(near.root.position.z).toBeGreaterThan(3.5)
    const far = place(actors, animal('actor:1', 'animal.dilophosaurus', 0, 20, Math.PI, 'warn'))
    expect(far.root.position.distanceTo(new Vector3(0, 0, 20))).toBeLessThan(1e-9)
    const away = place(actors, animal('actor:2', 'animal.dilophosaurus', 0, 5, 0, 'warn'))
    expect(away.root.position.distanceTo(new Vector3(0, 0, 5))).toBeLessThan(1e-9)
    // Found playing (seed 2 careful, r8-p-c14): a leaper a member shot lay dead at 1.2 m, facing you, the eye inside its head.
    const shot = place(actors, { ...animal('actor:3', 'animal.dilophosaurus', 0, 1.2, Math.PI, 'death'), clipTime: 0 })
    expect(shot.root.position.z).toBeGreaterThan(1.2 + 2.5)
  })

  // Lane/actors round two: a corpse eased back from the lens as it fell on you slid on along the ground as
  // you walked up to it again, since the ease followed your gap.
  it('keeps a corpse where it was drawn as it fell, however you pass it again, and leaves one first seen lying where it lies', () => {
    const actors = createActors()
    const at = (you: { x: number; z: number }, key: string, z: number, clipTime: number) => {
      actors.begin({ ...view([]), camera: { ...view([]).camera, at: { x: you.x, y: 1.65, z: you.z } } }, 0)
      return place(actors, { ...animal(key, 'animal.dilophosaurus', 0, z, Math.PI, 'death'), clipTime }).root.position.clone()
    }
    const fell = at({ x: 0, z: 0 }, 'actor:3', 1.2, 0)
    for (const you of [{ x: 0, z: -5 }, { x: 3, z: 0 }, { x: 0, z: 0.5 }, { x: -2, z: 4 }]) expect(at(you, 'actor:3', 1.2, 30).distanceTo(fell)).toBeLessThan(1e-9)
    // First seen lying, ten seconds after it died: it stays where the rules lay it as you walk right up to it.
    for (const z of [-20, -3, 0.2]) expect(at({ x: 0, z }, 'actor:4', 1.2, 10).distanceTo(new Vector3(0, 0, 1.2))).toBeLessThan(1e-9)
  })

  // Round five, step 1 (stranger H, exposed t~395: "a raptor lit red right in front of me was gone in the next
  // frame, with no hit mark and no die sound"): the rules lay a killed one down at once, and a hit that does
  // not kill changed nothing on the animal.
  it('flashes and staggers an animal a round hits, rocked back along the shot, and plays a kill\'s fall where it stood', () => {
    const actors = createActors()
    const meshes = (a: AssetInstance): Mesh[] => {
      const out: Mesh[] = []
      a.root.traverse((o) => (o as Mesh).isMesh && out.push(o as Mesh))
      return out
    }
    const flashed = (a: AssetInstance) => meshes(a).every((m) => ((m.material as Material as MeshBasicMaterial).color?.getHex?.() ?? -1) === HIT_READ.colour)
    const top = (a: AssetInstance) => new Box3().setFromObject(a.root).max.y
    // The shot's marks as the view lists them for the tick it lands: the muzzle at the hands, the blood at the ray's end.
    const shot = (z: number): EntityView[] => [
      { ...animal('fx:900:0:muzzle', 'fx.muzzle', 0, 0.6, 0, 'fire') },
      { ...animal('fx:900:0:blood', 'fx.blood', 0.1, z - 0.3, 0, 'attack'), at: { x: 0.1, y: 1.4, z: z - 0.3 } },
    ]
    // Round thirteen: the view names the animal its round hit (FirstPersonView.struck).
    const frame = (seconds: number, extra: EntityView[] = [], hit?: string, thrown?: Record<string, number>, lands?: FirstPersonView['lands']) => actors.begin({ ...view([]), entities: extra, ...(hit ? { struck: [hit] } : {}), ...(thrown ? { thrown } : {}), ...(lands ? { lands } : {}) }, seconds)
    // A raptor walking at you 13 m off, where packs are met; one round, which it lives through.
    const walking = { ...animal('actor:5', 'animal.velociraptor', 0, 13, Math.PI, 'walk'), clipTime: 0.2 }
    frame(0)
    const before = place(actors, walking)
    expect(flashed(before)).toBe(false)
    frame(0.05, [walking, ...shot(13)], 'actor:5')
    const hit = place(actors, walking)
    expect(flashed(hit)).toBe(true)
    const staggered = new Box3().setFromObject(hit.root)
    expect(staggered.equals(new Box3().setFromObject(before.root))).toBe(false)
    // The flash outlasts the rifle's fire pose (it stands over the line of the shot), then is spent; the stagger is
    // not. By a second it walks on as the rules have it.
    frame(0.3)
    expect(flashed(place(actors, walking))).toBe(true)
    frame(0.05 + AMMO.fireSeconds + 0.05)
    expect(flashed(place(actors, walking))).toBe(true)
    // Round six, step 2 (stranger J at 4 to 5 frames a second, the flare in hand): half a second from the shot at any
    // frame rate, and not red, which the flare lights every animal already.
    frame(0.05 + 0.5)
    expect(flashed(place(actors, walking))).toBe(true)
    const [r, g, b] = [(HIT_READ.colour >> 16) & 255, (HIT_READ.colour >> 8) & 255, HIT_READ.colour & 255]
    expect(Math.min(g, b)).toBeGreaterThan(0.8 * r)
    frame(0.05 + AMMO.fireSeconds + HIT_READ.flashSeconds + 0.01)
    const after = place(actors, walking)
    expect(flashed(after)).toBe(false)
    expect(after.root.position.z).toBeGreaterThan(13)
    frame(1.2)
    expect(place(actors, walking).root.position.z).toBe(13)
    // At 4 frames a second the flash still shows on the first frame drawn once the rifle's fire pose is over.
    const seven = { ...walking, key: 'actor:7' }
    frame(5)
    place(actors, seven)
    frame(5.25, [seven, ...shot(13).map((e) => ({ ...e, key: e.key.replace('900', '950') }))], 'actor:7')
    expect(flashed(place(actors, seven))).toBe(true)
    frame(5.5)
    expect(flashed(place(actors, seven))).toBe(true)
    frame(5.75)
    expect(flashed(place(actors, seven))).toBe(true)
    frame(6)
    expect(flashed(place(actors, seven))).toBe(false)

    // Round six, step 2 (found on the built page, sprawling, a raptor shot at 10 m at 4 frames a second): the round met it
    // where it stood between two frames; by the frame drawn with the blood it had come on two metres toward you, and the
    // flash went to nobody. Its neighbour is not flashed.
    const coming = { ...animal('actor:8', 'animal.velociraptor', 0, 12, Math.PI, 'run'), clipTime: 0.2 }
    const neighbour = { ...animal('actor:9', 'animal.velociraptor', 2.6, 12.4, Math.PI, 'warn'), clipTime: 0.2 }
    frame(7, [coming, neighbour])
    place(actors, coming)
    place(actors, neighbour)
    const on = { ...coming, at: { ...coming.at, z: 9.6 } }
    frame(7.25, [on, neighbour, ...shot(12).map((e) => ({ ...e, key: e.key.replace('900', '970') }))], 'actor:8')
    expect(flashed(place(actors, on))).toBe(true)
    expect(flashed(place(actors, neighbour))).toBe(false)

    // A kill: standing in one frame, the rules' corpse (its death clip held at its end) in the next.
    const lying = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    made.push(lying)
    lying.setPose('death', 0)
    frame(10)
    place(actors, { ...walking, key: 'actor:6' })
    const dead = { ...animal('actor:6', 'animal.velociraptor', 0, 13, Math.PI, 'death'), clipTime: 0 }
    frame(10.25, [dead, ...shot(13).map((e) => ({ ...e, key: e.key.replace('900', '990') }))], 'actor:6')
    const falling = place(actors, dead)
    expect(top(falling)).toBeGreaterThan(top(lying) + 0.2)
    // It goes down from how it ran: it never stands up first (playtest far-5, 1873).
    const ran = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    made.push(ran)
    ran.setPose('run', 0.2)
    expect(top(falling)).toBeLessThan(top(ran))
    frame(10.25 + HIT_READ.fallSeconds)
    const down = place(actors, dead)
    expect(top(down)).toBeCloseTo(top(lying), 5)
    // It comes to rest along the shot, away from you; one first seen lying stays where the rules lay it.
    expect(down.root.position.z).toBeCloseTo(13 + HIT_READ.throwMetres, 5)
    frame(20)
    expect(place(actors, { ...dead, key: 'actor:8' }).root.position.z).toBe(13)
    // 523: with a wall behind it, no farther than there is room.
    frame(30)
    place(actors, { ...walking, key: 'actor:9' })
    const byWall = { ...dead, key: 'actor:9' }
    frame(30.25, [byWall, ...shot(13).map((e) => ({ ...e, key: e.key.replace('900', '995') }))], 'actor:9', { 'actor:9': 0.2 })
    place(actors, byWall)
    frame(30.25 + HIT_READ.fallSeconds)
    expect(place(actors, byWall).root.position.z).toBeCloseTo(13.2, 5)
    // 572 (far-11, 2026-12-27: "the dead raptor was gone half a second later"): on a bank that rises behind it, it lies on that and not in it, all along.
    const RISE = 0.4, flat = new Box3().setFromObject(place(actors, { ...dead, key: 'actor:12' }).root)
    frame(40)
    place(actors, { ...walking, key: 'actor:11' })
    const onBank = { ...dead, key: 'actor:11' }
    frame(40.25, [onBank, ...shot(13).map((e) => ({ ...e, key: e.key.replace('900', '997') }))], 'actor:11', { 'actor:11': 1.2 }, { 'actor:11': { up: 1.2 * RISE, slope: { x: 0, z: RISE } } })
    place(actors, onBank)
    for (const later of [HIT_READ.fallSeconds, 9]) {
      frame(40.25 + later)
      const { root } = place(actors, onBank)
      root.updateMatrixWorld(true)
      const over: number[] = []
      root.traverse((o) => {
        const m = o as Mesh
        if (!m.isMesh) return
        const at = m.geometry.getAttribute('position')
        for (let k = 0; k < at.count; k++) { const p = new Vector3(at.getX(k), at.getY(k), at.getZ(k)).applyMatrix4(m.matrixWorld); over.push(p.y - (p.z - 13) * RISE) }
      })
      // As deep in the bank as it lies in level ground, and no more; before, its middle was half a metre under it.
      expect(Math.min(...over)).toBeGreaterThan(flat.min.y - 0.12)
      expect(Math.max(...over)).toBeGreaterThan(flat.max.y - 0.2)
    }
  })

  // 2026-12-27: one shot while it ate, slept or walked its round lay flat in the very next frame, for the screen kept no count of it as standing.
  it('has one that is shot as it goes about its night fall as any other, to where and as the rules lay it', () => {
    for (const does of ['walks', 'eats', 'looks', 'comes'] as const) {
      const actors = createActors(), key = 'actor:5', frame = (now: number, more: Partial<FirstPersonView> = {}) => actors.begin({ ...view([]), prowls: { [key]: does }, ...more }, now)
      const lives = { ...animal(key, 'animal.velociraptor', 0, 13, Math.PI, 'walk'), lies: Math.PI, clipTime: 0.2 }, dead = { ...animal(key, 'animal.velociraptor', 0.9, 14.5, Math.PI + 1, 'death'), clipTime: 0, tilt: 0.2, roll: -0.1 }
      frame(0)
      place(actors, lives)
      frame(0.1, { struck: [key] })
      const falling = place(actors, dead)
      expect(new Box3().setFromObject(falling.root).max.y, does).toBeGreaterThan(1)
      expect(falling.root.position.z, does).toBeLessThan(13.8)
      frame(0.1 + HIT_READ.fallSeconds)
      const { root } = place(actors, dead)
      expect([root.position.x, root.position.z].map((x) => +x.toFixed(3)), does).toEqual([0.9, 14.5])
      const front = new Vector3(0, 0, 1).applyQuaternion(root.quaternion)
      expect(Math.atan2(front.x, front.z), does).toBeCloseTo(1 - Math.PI, 1)
    }
  })

  // Round thirteen, step 4 (R154: a pack's others hold at the frame's edge while one shows itself): measured on the scripted
  // first-timer's nights over the three parks, a hostile pack hunter stood still in its walk clip in 1 of 5 samples
  // (treading on the spot: the night's walk is drawn on the clock at the pack's full pace), and one at a trot slid.
  it('steps a walking pack hunter by the ground it covers, and stands it once it stops', () => {
    const actors = createActors()
    const poses: [string, number][] = []
    const raptor = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    made.push(raptor)
    const setPose = raptor.setPose.bind(raptor)
    raptor.setPose = (clip, t) => (poses.push([clip, t]), setPose(clip, t))
    const at = (z: number, seconds: number) => {
      const e = { ...animal('actor:2', 'animal.velociraptor', 0, z, Math.PI, 'walk'), clipTime: seconds }
      actors.begin({ ...view([]), entities: [e] }, seconds)
      poses.length = 0
      actors.placed(e, raptor)
      return poses.find(([c]) => c === 'walk' || c === 'idle')!
    }
    at(-20, 0)
    // At half its pace (7 m/s for a raptor) its walk runs at half the clock.
    const [, a] = at(-20 + 0.35, 0.1)
    const [, b] = at(-20 + 0.7, 0.2)
    expect(b - a).toBeCloseTo(0.05, 6)
    // Held where it stands: walking for a moment, then standing.
    expect(at(-19.3, 0.25)[0]).toBe('walk')
    expect(at(-19.3, 0.4)[0]).toBe('idle')
    // And off again.
    expect(at(-18.6, 0.5)[0]).toBe('walk')
  })

  // Round fourteen, step 4 (R150, the owner: "if you spent forever painting a dinosaur, then that painted dinosaur should show up a lot").
  it('dresses an animal the player painted in its coat at night, and no other of its kind', () => {
    const actors = createActors()
    const painted = animal('actor:5', 'animal.velociraptor', 0, 20, Math.PI, 'idle')
    const plain = animal('actor:6', 'animal.velociraptor', 2, 20, Math.PI, 'idle')
    const codes = (a: AssetInstance) => {
      const out = new Set<number>()
      a.root.traverse((o) => (o as Mesh).isMesh && out.add(((o as Mesh).geometry.getAttribute('uv')?.getX(0) ?? -1)))
      return [...out].sort().join()
    }
    actors.begin({ ...view([]), entities: [painted, plain], coats: { 'actor:5': 'rust', 'actor:6': 'no such tin' } }, 3)
    const a = place(actors, painted)
    const b = place(actors, plain)
    expect(codes(a)).not.toBe(codes(b))
    // Unpainted (a reload before the paint): its own hide again.
    actors.begin({ ...view([]), entities: [painted, plain] }, 4)
    actors.placed(painted, a)
    expect(codes(a)).toBe(codes(b))
  })

  // Round fifteen, step 4 (lane/pack's second fight, notes/design/round-6/pack.md: a turned pair "keeps keepMetres from you ...
  // and walks with you"): one walking or limping with its eyes on you keeps its head on you; one walking past does not.
  it('keeps the head of a pack hunter walking or limping with its eyes on you on you, and leaves one not looking its own', () => {
    const skullOff = (clip: EntityView['clip'], looking: boolean) => {
      const actors = createActors()
      // 16 m off to your front left, walking across your look (facing +X), 90 degrees off you.
      const e = animal('actor:8', 'animal.velociraptor', -6, 15, Math.PI / 2, clip)
      actors.begin(view(looking ? [{ key: 'actor:8', kind: 'look' }] : []), 20)
      const a = place(actors, e)
      a.root.updateMatrixWorld(true)
      const skull = a.root.getObjectByName('skull')!
      const d = skull.getWorldDirection(new Vector3())
      const at = skull.getWorldPosition(new Vector3())
      return Math.abs(Math.atan2(Math.sin(Math.atan2(d.x, d.z) - Math.atan2(-at.x, -at.z)), Math.cos(Math.atan2(d.x, d.z) - Math.atan2(-at.x, -at.z)))) * (180 / Math.PI)
    }
    for (const clip of ['walk', 'limp'] as const) {
      expect(skullOff(clip, true), clip).toBeLessThan(90 - HOLD.headDegrees + 15)
      expect(skullOff(clip, false), clip).toBeGreaterThan(60)
    }
  })

  // Round fifteen, step 3 (round fourteen's frames: "From behind at 30 m in the dark, the hurt stegosaurus is a black blob ...
  // Its limp does not read"): far off, the weak hip's sag is drawn larger (HURT_GAIT); near, it is Astra's limp alone.
  it('rocks a hurt large animal far off harder on its weak beat than one near you', () => {
    const rocking = (metres: number) => {
      const actors = createActors()
      const a = getAsset('animal.stegosaurus', assetSpec('animal.stegosaurus').size, 0, 'breach')
      made.push(a)
      let most = 0
      let deepest = 0
      // Walking straight away from you at the large animals' wander, over two strides' worth of frames.
      for (let i = 0; i < 120; i++) {
        const seconds = 10 + i / 30
        const e = { ...animal('actor:4', 'animal.stegosaurus', 0, metres + 1.5 * (i / 30), 0, 'limp'), clipTime: seconds }
        actors.begin({ ...view([]), entities: [e] }, seconds)
        a.root.position.set(e.at.x, 0, e.at.z)
        a.root.rotation.set(0, 0, 0, 'YXZ')
        a.setPose('limp', e.clipTime)
        actors.placed(e, a)
        most = Math.max(most, a.root.rotation.z)
        deepest = Math.min(deepest, a.root.position.y)
      }
      return { most, deepest }
    }
    const near = rocking(6)
    const far = rocking(30)
    expect(far.most - near.most).toBeGreaterThan(0.8 * HURT_GAIT.roll)
    expect(far.deepest - near.deepest).toBeLessThan(-0.8 * HURT_GAIT.drop * assetSpec('animal.stegosaurus').size[1])
  })

  // R402, 2026-12-27: from the lift every hunter past 33 m hung in the air at 33 m, before the trees between and with no shadow by lightning.
  it('leaves an animal where it stands as far as he sees from over the mist, and draws it in only past that', () => {
    const at = (metres: number, over?: number): number => {
      const actors = createActors(), one = animal('actor:5', 'animal.velociraptor', 0, metres, Math.PI, 'idle')
      actors.begin({ ...view([]), entities: [one], ...(over === undefined ? {} : { over }) }, 3)
      const { root } = place(actors, one), eye = view([]).camera.at
      return Math.hypot(root.position.x - eye.x, root.position.y - eye.y, root.position.z - eye.z)
    }
    expect(at(60)).toBeCloseTo(FAR_SHAPES.depthMetres, 1)
    expect(at(60, 2)).toBeCloseTo(60, 0)
    expect(at(105, 2)).toBeCloseTo(FAR_SHAPES.depthMetres + 2 * NIGHT_PRINT.overMetres, 1)
  })

  // Round fifteen, step 6 (round fourteen's frames: "past 24 m any coat is gone (far shapes)"): far off, a painted animal is a
  // dark of its coat's colour, the unpainted ones the flat dark shape.
  it('draws a painted animal past the far shapes\' start in a dark of its coat, an unpainted one in the flat dark', () => {
    const actors = createActors()
    const painted = animal('actor:5', 'animal.stegosaurus', -3, 40, Math.PI, 'idle')
    const plain = animal('actor:6', 'animal.stegosaurus', 3, 40, Math.PI, 'idle')
    actors.begin({ ...view([]), entities: [painted, plain], coats: { 'actor:5': 'rust' } }, 3)
    const colourOf = (a: AssetInstance) => {
      let c: Color | undefined
      a.root.traverse((o) => (o as Mesh).isMesh && (c ??= ((o as Mesh).material as MeshBasicMaterial).color))
      return c!
    }
    const a = colourOf(place(actors, painted))
    const b = colourOf(place(actors, plain))
    expect(b.getHex()).toBe(FAR_SHAPES.colour)
    // Redder than the flat dark, and still dark.
    expect(a.r - a.g).toBeGreaterThan(b.r - b.g + 0.05)
    expect(Math.max(a.r, a.g, a.b)).toBeLessThan(0.35)
  })

  // Round fourteen, step 3 (art/answers, "Wounded retreat"; the owner: "They'll retreat quickly.").
  it('steps a hurt animal in Astra\'s limp by the ground it covers, a hunter at its hurt pace in its limping run', () => {
    const go = (asset: AssetName, metresPerSecond: number) => {
      const actors = createActors()
      const a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
      made.push(a)
      const poses: [string, number][] = []
      const setPose = a.setPose.bind(a)
      a.setPose = (clip, t) => (poses.push([clip, t]), setPose(clip, t))
      const out: [string, number][] = []
      for (let i = 0; i < 4; i++) {
        const seconds = 10 + i / 30
        const e = { ...animal('actor:4', asset, 0, 40 + metresPerSecond * (i / 30), 0, 'limp'), clipTime: seconds }
        actors.begin({ ...view([]), entities: [e] }, seconds)
        poses.length = 0
        actors.placed(e, a)
        out.push(poses.find(([c]) => c === 'limp' || c === 'limpRun')!)
      }
      return { out, a }
    }
    // A triceratops walking home at the large animals' wander: its limp at the pace it was cut for.
    const tri = go('animal.triceratops', 1.5)
    expect(tri.out.at(-1)![0]).toBe('limp')
    expect(tri.out[3]![1] - tri.out[2]![1]).toBeCloseTo(1 / 30, 4)
    // A raptor going at its hurt pace (7 m/s at 0.75): the limping run, at the pace it was cut for.
    const raptor = go('animal.velociraptor', 5.25)
    expect(raptor.out.at(-1)![0]).toBe('limpRun')
    expect(raptor.out[3]![1] - raptor.out[2]![1]).toBeCloseTo(1 / 30, 4)
    // Slower, the same raptor limps.
    expect(go('animal.velociraptor', 1.5).out.at(-1)![0]).toBe('limp')
  })

  // Round fourteen, step 2 (round thirteen's own report: "Waiting pack hunters now stand still in idle: better than treading on
  // the spot, but they do not look as if they are thinking").
  it('stands a holding pack in Astra\'s watch, no two at one place in it, each head on you; a compy keeps its idle', () => {
    const actors = createActors()
    actors.begin({ ...view([]) }, 50)
    const posed = (key: string, asset: AssetName, x: number, z: number, facing: number) => {
      const a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
      made.push(a)
      const poses: [string, number][] = []
      const setPose = a.setPose.bind(a)
      a.setPose = (clip, t) => (poses.push([clip, t]), setPose(clip, t))
      const e = animal(key, asset, x, z, facing, 'idle')
      a.root.position.set(x, 0, z)
      a.root.rotation.set(0, facing, 0)
      a.setPose('idle', e.clipTime)
      actors.placed(e, a)
      return { a, last: poses.at(-1)! }
    }
    // Three of a pack holding 14 m off (past NOTICE's turn), each turned 40 degrees off you.
    const toYou = Math.atan2(0 - 0, 0 - 14)
    const pack = [11, 12, 13].map((id, i) => posed(`actor:${id}`, 'animal.velociraptor', i - 1, 14, toYou + 0.7))
    const length = pack[0]!.a.clipLength('watch')
    for (const { last } of pack) expect(last[0]).toBe('watch')
    const phases = pack.map(({ last }) => (last[1] % length) / length)
    for (let i = 0; i < phases.length; i++)
      for (let j = i + 1; j < phases.length; j++) {
        const apart = Math.abs(phases[i]! - phases[j]!)
        expect(Math.min(apart, 1 - apart)).toBeGreaterThan(0.15)
      }
    // Its head is turned toward you, past its body's heading.
    for (const { a } of pack) {
      a.root.updateMatrixWorld(true)
      const skull = a.root.getObjectByName('skull')!
      const d = skull.getWorldDirection(new Vector3())
      const at = skull.getWorldPosition(new Vector3())
      const off = Math.atan2(Math.sin(Math.atan2(d.x, d.z) - Math.atan2(-at.x, -at.z)), Math.cos(Math.atan2(d.x, d.z) - Math.atan2(-at.x, -at.z)))
      expect(Math.abs(off) * (180 / Math.PI)).toBeLessThan(40 - 20)
    }
    expect(posed('actor:20', 'animal.compy', 0, 6, toYou).last[0]).toBe('idle')
  })

  // Round thirteen (stranger S, breach-s compact 633, frame 120: a triceratops shot "showed nothing", "so I could not tell
  // whether to fight it or run"): the blood was matched within 3 m of an animal's middle, and a large one's hide is 4 m
  // from it; the big one had no blood at all. The view names what the round hit.
  // Round fourteen (art/answers, Astra's flinch; the brief: "a person at 30 m must be able to say 'I hurt it and it did not fall'").
  it('answers a round on a large animal or the big one: a flash, a recoil on its feet, then its head turned to you', () => {
    for (const [key, asset] of [['actor:3', 'animal.triceratops'], ['headline', 'animal.apex']] as const) {
      const actors = createActors()
      const toYou = Math.atan2(-3, 10)
      // Charging past you, turned 40 degrees off you.
      const big = { ...animal(key, asset, 3, -10, toYou + 0.7, 'charge'), clipTime: 0.3 }
      const flashed = (a: AssetInstance) => {
        let all = true
        a.root.traverse((o) => (o as Mesh).isMesh && (all &&= ((o as Mesh).material as MeshBasicMaterial).color?.getHex?.() === HIT_READ.colour))
        return all
      }
      const headAt = (a: AssetInstance) => {
        a.root.updateMatrixWorld(true)
        return (a.root.getObjectByName('head') ?? a.root.getObjectByName('skull'))!.getWorldPosition(new Vector3())
      }
      const head = (a: AssetInstance) => {
        const h = (a.root.getObjectByName('head') ?? a.root.getObjectByName('skull'))!
        a.root.updateMatrixWorld(true)
        const d = h.getWorldDirection(new Vector3())
        const at = h.getWorldPosition(new Vector3())
        // Degrees between where its head points and you.
        return Math.abs(Math.atan2(Math.sin(Math.atan2(d.x, d.z) - Math.atan2(-at.x, -at.z)), Math.cos(Math.atan2(d.x, d.z) - Math.atan2(-at.x, -at.z)))) * (180 / Math.PI)
      }
      const frame = (seconds: number, hit = false) => actors.begin({ ...view([]), entities: [big], ...(hit ? { struck: [key] } : {}) }, seconds)
      frame(0)
      const before = place(actors, big)
      const off = head(before)
      expect(flashed(before)).toBe(false)
      frame(0.1, true)
      const hit = place(actors, big)
      expect(flashed(hit), key).toBe(true)
      const struckAt = headAt(hit)
      const length = hit.clipLength('flinch')
      // Round fifteen (round fourteen's frames: the flash covered the whole flinch): the flash is over before it recoils.
      const recoil = 0.1 + HIT_READ.recoilFlashSeconds
      frame(recoil - 0.01)
      const flashing = place(actors, big)
      expect(flashed(flashing), key).toBe(true)
      expect(headAt(flashing).distanceTo(struckAt), key).toBeLessThan(1e-6)
      // At its peak the head is thrown back along its own line and up, its feet where they were: it did not fall.
      frame(recoil + 0.11)
      const peak = place(actors, big)
      expect(flashed(peak), key).toBe(false)
      const back = headAt(peak).sub(struckAt)
      expect(-(back.x * Math.sin(big.facing) + back.z * Math.cos(big.facing)), key).toBeGreaterThan(0.05)
      expect(back.y, key).toBeGreaterThan(-0.05)
      expect([peak.root.position.x, peak.root.position.z], key).toEqual([big.at.x, big.at.z])
      // Its head stays its own through the flinch, and comes round to you after it.
      expect(Math.abs(head(peak) - off), key).toBeLessThan(15)
      frame(recoil + length + 0.3)
      expect(head(place(actors, big)), key).toBeLessThan(off - 20)
      // And back to its own heading once the look is over.
      frame(recoil + length + HIT_READ.lookSeconds + 0.1)
      expect(head(place(actors, big)), key).toBeCloseTo(off, 3)
    }
  })

  // Round five, step 4 (stranger H, s-037 and e-107): "the same trio of raptors standing in a row under the
  // waypoint ... the same in both parks".
  it('stands a waiting pack each in a stance of its own, which changes with the place, and keeps each head on you', () => {
    const at = (key: string, x: number, z: number) => animal(key, 'animal.velociraptor', x, z, Math.PI, 'idle')
    const trio = [at('actor:12', 0, 13), at('actor:13', 1, 13), at('actor:14', 2, 13)].map(stanceOf)
    expect(new Set(trio).size).toBe(3)
    // The same three ids in another place: not the same stances in the same order.
    const places = [[40, 80], [-120, 30], [300, 300], [7, -60]].map(([x, z]) => [12, 13, 14].map((i) => stanceOf(at(`actor:${i}`, x!, z!))).join(''))
    expect(new Set([trio.join(''), ...places]).size).toBeGreaterThan(1)
    // Drawn: tall carries the head higher than as drawn, low carries it lower; the head stays level in both.
    const skull = (stance: number) => {
      const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
      made.push(a)
      a.root.userData.stance = stance
      a.setPose('idle', 0.4)
      a.root.updateMatrixWorld(true)
      const head = a.root.getObjectByName('skull')!
      return { y: head.getWorldPosition(new Vector3()).y, pitch: new Vector3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new (head.quaternion.constructor as new () => typeof head.quaternion)())).y }
    }
    const [plain, low, tall] = [0, 1, 2].map(skull)
    expect(tall!.y).toBeGreaterThan(plain!.y + 0.05)
    expect(low!.y).toBeLessThan(plain!.y - 0.05)
    expect(Math.abs(low!.pitch - plain!.pitch)).toBeLessThan(0.08)
    expect(Math.abs(tall!.pitch - plain!.pitch)).toBeLessThan(0.08)
    // Round ten, step 3 (round nine: "two heads overlap in every frame here" at 12 m): warning, the three eye pairs stand
    // apart in height by 0.15 m (two print pixels at 12 m) and more at every moment of the hiss, and the heads turn apart.
    const eyes = (stance: number, t: number) => {
      const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
      made.push(a)
      a.root.userData.stance = stance
      a.setPose('warn', t)
      a.root.updateMatrixWorld(true)
      const head = a.root.getObjectByName('skull')!
      return { y: head.getWorldPosition(new Vector3()).y, look: new Vector3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new (head.quaternion.constructor as new () => typeof head.quaternion)())) }
    }
    for (let t = 0; t < 1.8; t += 0.15) {
      const ys = [0, 1, 2].map((s) => eyes(s, t).y).sort((p, q) => p - q)
      expect(ys[1]! - ys[0]!).toBeGreaterThan(0.15)
      expect(ys[2]! - ys[1]!).toBeGreaterThan(0.15)
    }
    const [l0, l1, l2] = [0, 1, 2].map((s) => eyes(s, 0.4).look)
    expect(Math.atan2(l1!.x, l1!.z) - Math.atan2(l0!.x, l0!.z)).toBeGreaterThan(0.15)
    expect(Math.atan2(l2!.x, l2!.z) - Math.atan2(l0!.x, l0!.z)).toBeLessThan(-0.15)
  })

  // Round five, step 2 (stranger H, breach-h finding 15: "a teal figure by a bench (a body? a guard sitting?)").
  it('draws a member dead for you as the prone cut, with his mark and his rifle once his fall has settled', () => {
    const him = (clipTime: number): EntityView => ({ ...animal('member:2', 'person.detail', 0, 3.5, Math.PI, 'death'), clipTime, variant: 2 })
    const lone = (clipTime: number, intercept: FirstPersonView['intercept'] = undefined) => fallen([him(clipTime)], intercept)
    const falling = lone(0.5)
    expect(falling.map((e) => e.asset)).toEqual(['person.detail'])
    expect(falling[0]!.variant).toBe(14)
    expect(lone(FALLEN.settleSeconds).map((e) => e.asset).sort()).toEqual(['person.detail', 'prop.fall', 'prop.rifle'])
    expect(lone(FALLEN.settleSeconds).find((e) => e.asset === 'prop.rifle')!.variant).toBe(2)
    // In a drawn scene his mark and rifle are there from its start: the scene grows the mark under him and keeps his rifle in his own clip (art/guard).
    expect(lone(0.1, { member: 'member:2', by: 'actor:7', seconds: 0.1 })).toHaveLength(3)
    expect(lone(0.1, { member: 'member:2', by: null, seconds: 0.1 })).toHaveLength(1)
    // One who lived and stops the blow stays as he is; so does the man the claw takes.
    const lived = { ...him(0.5), clip: 'fire' as const }
    const claw = { ...him(0.5), key: 'opening:member:0' }
    expect(fallen([lived, claw], undefined)).toEqual([lived, claw])
    // The settle is the kit's own: his death clip's length.
    const kit = getAsset('person.detail', assetSpec('person.detail').size, 14, 'breach')
    made.push(kit)
    expect(kit.clipLength('death')).toBeCloseTo(FALLEN.settleSeconds, 5)
  })

  // lane/actors round two (tools/actors/seen.ts): the rules keep most animals 50 to 150 m off the route,
  // past the 34 m far plane, so a whole night showed one in a few dozen of its seconds.
  it('draws an animal past the fog\'s first metres as a shape, past the far plane on its own line of sight, and gives its colours back when it comes in', () => {
    const actors = createActors()
    const eye = new Vector3(0, 1.65, 0)
    const mats = (a: AssetInstance) => {
      const out: unknown[] = []
      a.root.traverse((o) => 'material' in o && out.push(o.material))
      return out
    }
    actors.begin(view([]), 0)
    const e = animal('actor:0', 'animal.stegosaurus', 30, 70, 0, 'walk')
    const steg = getAsset(e.asset, assetSpec(e.asset).size, 0, 'breach')
    made.push(steg)
    const own = mats(steg)
    const at = (x: number, z: number) => {
      steg.root.position.set(x, 0, z)
      steg.root.scale.setScalar(1)
      actors.placed({ ...e, at: { x, y: 0, z } }, steg)
    }
    at(30, 70)
    const where = steg.root.position.clone()
    // Inside the far plane, on the line from the eye to where the rules stand it, scaled to cover what it would there.
    expect(where.distanceTo(eye)).toBeLessThan(34)
    const along = new Vector3(30, 0, 70).sub(eye).normalize()
    expect(where.clone().sub(eye).normalize().distanceTo(along)).toBeLessThan(1e-9)
    expect(steg.root.scale.x).toBeCloseTo(where.distanceTo(eye) / new Vector3(30, 0, 70).distanceTo(eye), 9)
    expect(mats(steg)).not.toEqual(own)
    // Come in to 12 m: where the rules stand it, at its own size, in its own colours.
    at(0, 12)
    expect(steg.root.position.distanceTo(new Vector3(0, 0, 12))).toBeLessThan(1e-9)
    expect(mats(steg)).toEqual(own)
    // At 28 m, where the fog has begun to eat it, it is a shape where it stands, lit pool or not.
    actors.begin({ ...view([]), lamps: [{ key: 'lamp:9', at: { x: 0, y: 6.07, z: 30 }, colour: 0xffffff, on: true }] }, 0)
    at(0, 28)
    expect(steg.root.position.distanceTo(new Vector3(0, 0, 28))).toBeLessThan(1e-9)
    expect(mats(steg)).not.toEqual(own)
  })

  it('draws a risen or moving hunter from 15 m in its night body (darkened, cutting the fog), past 24 m the far shape, and one still feeding as it was', () => {
    const actors = createActors()
    const kinds = (a: AssetInstance) => {
      const out = new Set<string>()
      a.root.traverse((o) => {
        const m = (o as Mesh).material as Material | undefined
        if (m) out.add(`${m.type}:${(m as ShaderMaterial).defines?.NIGHT_BODY ? 'body' : (m as ShaderMaterial).defines?.NIGHT ? 'stock' : ''}`)
      })
      return [...out].sort()
    }
    const at = (a: AssetInstance, e: EntityView, z: number, glints: readonly Glint[] = []) => {
      actors.begin(view(glints), 0)
      a.root.position.set(0, 0, z)
      a.root.scale.setScalar(1)
      if (e.clip) a.setPose(e.clip, e.clipTime)
      actors.placed({ ...e, at: { x: 0, y: 0, z } }, a)
    }
    const stalk = animal('actor:1', 'animal.velociraptor', 0, 18, Math.PI, 'walk')
    const raptor = getAsset(stalk.asset, assetSpec(stalk.asset).size, 0, 'breach')
    made.push(raptor)
    const own = kinds(raptor)
    expect(own).toEqual(['ShaderMaterial:stock'])
    // Stalking at 18 m: the kit's own stock with NIGHT_BODY, its lit colours kept, its unlit parts darkened out of the fog.
    at(raptor, stalk, 18)
    expect(kinds(raptor)).toEqual(['ShaderMaterial:body'])
    // At 30 m the far shape, as any animal there.
    at(raptor, stalk, 30)
    expect(kinds(raptor)).toEqual(['MeshBasicMaterial:'])
    // The muzzle's flash (look sets farFlash) lifts the far shape at 30 m, less at 50 m, and leaves it dark again after.
    const grey = (a: AssetInstance) => {
      let c = 0
      a.root.traverse((o) => { const m = (o as Mesh).material as MeshBasicMaterial | undefined; if (m?.color) c = m.color.r + m.color.g + m.color.b })
      return c
    }
    const dark = grey(raptor)
    farFlash.value = 1
    at(raptor, stalk, 30)
    const near = grey(raptor)
    at(raptor, stalk, 50)
    const further = grey(raptor)
    farFlash.value = 0
    at(raptor, stalk, 30)
    expect(near).toBeGreaterThan(further)
    expect(further).toBeGreaterThan(dark)
    expect(grey(raptor)).toBeCloseTo(dark, 6)
    // Up close it is the kit's own again.
    at(raptor, stalk, 5)
    expect(kinds(raptor)).toEqual(own)
    // Feeding, it has not risen: it stays hidden as it is, the stock near and the flat dark shape far.
    const feeding = { ...stalk, key: 'actor:2', clip: 'eat' as const }
    const fed = getAsset(feeding.asset, assetSpec(feeding.asset).size, 0, 'breach')
    made.push(fed)
    at(fed, feeding, 18)
    expect(kinds(fed)).toEqual(own)
    at(fed, feeding, 30)
    expect(kinds(fed)).toEqual(['MeshBasicMaterial:'])
    // Watching you (the rules' glint) in its idle, it reads.
    const watching = { ...stalk, key: 'actor:3', clip: 'idle' as const }
    const watcher = getAsset(watching.asset, assetSpec(watching.asset).size, 0, 'breach')
    made.push(watcher)
    at(watcher, watching, 18, [{ key: 'actor:3', kind: 'look' }])
    expect(kinds(watcher)).toEqual(['ShaderMaterial:body'])
  })

  it('stages the bite on the mark at scale 1, its large one taking the small one, lit by the one post', () => {
    const actors = createActors()
    const mark = { x: 40, y: 0, z: 60 }
    const bite = { large: 'tyrannosaurus' as const, mark, facing: Math.PI, seconds: 3.1 + 0.62 }
    actors.begin({ ...view([]), opening: { beat: 'outside', doorShut: null, caught: 0, mapRaised: false, moments: [], bite } }, 0)
    // The view's own placement (an enlarged prey far off) is replaced by the kit's.
    const large = place(actors, { ...animal('opening:large', 'animal.apex', 0, 0, 0, 'attack'), clipTime: 0.6 })
    const small = place(actors, { ...animal('opening:small', 'animal.gallimimus', 9, 9, 0, 'death'), scale: 2.5 })
    for (const a of [large, small]) {
      expect(a.root.scale.x).toBe(1)
      expect(Math.hypot(a.root.position.x - mark.x, a.root.position.z - mark.z)).toBeLessThan(8)
    }
    // In its jaws: within a body's length of the large one's head.
    const head = large.root.getObjectByName('skull') ?? large.root.getObjectByName('head')!
    expect(head.getWorldPosition(new Vector3()).distanceTo(small.root.position)).toBeLessThan(4)
    const post = place(actors, { ...animal('opening:post', 'prop.lamp', mark.x + 3.2, mark.z + 1.35, Math.PI * 1.5, 'on'), asset: 'prop.lamp' })
    expect(post).toBeDefined()
    const lights = actors.lights()
    expect(lights.length).toBeGreaterThan(0)
    for (const [x, , z] of lights) expect(Math.hypot(x - mark.x, z - mark.z)).toBeLessThan(5)
    // The large one looks up at you after the bite: its eyes join the batch.
    actors.begin({ ...view([]), opening: { beat: 'map', doorShut: null, caught: 0, mapRaised: false, moments: [], bite: { ...bite, seconds: 3.1 + 1.6 } } }, 0)
    place(actors, { ...animal('opening:large', 'animal.apex', 0, 0, 0, 'eat'), clipTime: 0 })
    place(actors, animal('opening:small', 'animal.gallimimus', 9, 9, 0, 'death'))
    expect(actors.pairs()).toHaveLength(1)
  })

  // Lane/pack's cold read of its own frames (notes/design/round-6/pack-frames/wounded-008.png): "nothing says it was hurt rather
  // than missed": the round's long white flash hid the stagger and the rules had it running from the next tick.
  it('plays Astra\'s struck where a round wounded a pack hunter, flashed only at its start, then turns it out after the rules\' run', () => {
    const actors = createActors()
    const meshes = (a: AssetInstance) => { const out: Mesh[] = []; a.root.traverse((o) => (o as Mesh).isMesh && out.push(o as Mesh)); return out }
    const flashed = (a: AssetInstance) => meshes(a).every((m) => ((m.material as Material as MeshBasicMaterial).color?.getHex?.() ?? -1) === HIT_READ.colour)
    // 7 m ahead along -Z, it was coming at you; the rules turn it at once and it limps away (facing -Z).
    const at = (z: number) => ({ ...animal('actor:4', 'animal.velociraptor', 0, z, Math.PI, 'limpRun'), clipTime: 0 })
    const hurt = { 'actor:4': { phase: 'run' as const, seconds: 0, hurt: true } }
    const H = TURNED_READ.hurt
    const struck = 14 / 30
    actors.begin({ ...view([]), entities: [at(-7)], struck: ['actor:4'], turned: hurt }, 0)
    const first = place(actors, at(-7))
    expect(flashed(first)).toBe(true)
    expect(first.root.userData.woundSide).toBe(-1)
    actors.begin({ ...view([]), entities: [at(-7.6)], turned: hurt }, H.flashSeconds + 0.02)
    const recoiling = place(actors, at(-7.6))
    expect(flashed(recoiling)).toBe(false)
    // Where the rules hold it for its stagger (WOUND.staggerSeconds), on the heading it had when the round met it (toward you, +Z).
    expect(recoiling.root.position.z).toBeCloseTo(-7.6)
    expect(Math.abs(recoiling.root.rotation.y)).toBeLessThan(1e-6)
    // Past its struck it is where the rules have it, going away, its wound on the same side.
    actors.begin({ ...view([]), entities: [at(-11)], turned: hurt }, struck + 0.01)
    const going = place(actors, at(-11))
    expect(going.root.position.z).toBeCloseTo(-11)
    expect(Math.abs(Math.atan2(Math.sin(going.root.rotation.y - Math.PI), Math.cos(going.root.rotation.y - Math.PI)))).toBeLessThan(1e-6)
    expect(going.root.userData.woundSide).toBe(-1)
    // Round eighteen (art/night-bodies' knockdown; round seventeen's far flash gone): met 18 m off, where struck is a smear,
    // it is knocked down facing the shot, flashed no longer than near.
    const far = (z: number) => ({ ...animal('actor:5', 'animal.velociraptor', 0, z, Math.PI, 'limpRun'), clipTime: 0 })
    const farHurt = { 'actor:5': { phase: 'run' as const, seconds: 0, hurt: true } }
    actors.begin({ ...view([]), entities: [far(-18)], struck: ['actor:5'], turned: farHurt }, 10)
    expect(flashed(place(actors, far(-18)))).toBe(true)
    actors.begin({ ...view([]), entities: [far(-18)], turned: farHurt }, 10 + H.flashSeconds + 0.03)
    const knocked = place(actors, far(-18))
    expect(flashed(knocked)).toBe(false)
    expect(Math.abs(knocked.root.rotation.y)).toBeLessThan(1e-6)
    // On its side: its skull lies lower than standing, at her frame 5 (0.17 s).
    const skullY = (a: AssetInstance) => { a.root.updateMatrixWorld(true); return a.root.getObjectByName('skull')!.getWorldPosition(new Vector3()).y }
    actors.begin({ ...view([]), entities: [far(-18)], turned: farHurt }, 10 + 5 / 30)
    const down = skullY(place(actors, far(-18)))
    const near = { ...animal('actor:11', 'animal.velociraptor', 0, -7, Math.PI, 'limpRun'), clipTime: 0 }
    actors.begin({ ...view([]), entities: [near], struck: ['actor:11'], turned: { 'actor:11': { phase: 'run', seconds: 0, hurt: true } } }, 20)
    place(actors, near)
    actors.begin({ ...view([]), entities: [near], turned: { 'actor:11': { phase: 'run', seconds: 0, hurt: true } } }, 20 + 5 / 30)
    expect(down).toBeLessThan(skullY(place(actors, near)) - 0.2)
    // Whole again (a reload back past its wound), the rig is told so.
    actors.begin({ ...view([]), entities: [at(-11)] }, 5)
    expect(place(actors, { ...at(-11), clip: 'run' }).root.userData.woundSide).toBeUndefined()
  })

  // R162 and pack.md: a follower is seen to follow (its head on you, pacing with you); the riser steps into the open; the mate
  // of one your round killed goes down to the body and calls before it comes (Astra's art/second-fight clips).
  it('draws the second fight\'s turned pair in Astra\'s clips: pace and focus, the mate looking back, rise with its step, mourn', () => {
    const actors = createActors()
    const skullYaw = (a: AssetInstance) => {
      const head = a.root.getObjectByName('skull')!
      a.root.updateMatrixWorld(true)
      return new Vector3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new (a.root.quaternion.constructor as typeof import('three').Quaternion)())).setY(0).normalize()
    }
    // Walking across your look 16 m ahead: a follower paces, its focus on you; a stranger to the second fight walks.
    const walker = (x: number) => ({ ...animal('actor:2', 'animal.velociraptor', x, -16, Math.PI / 2, 'walk'), clipTime: 0.3 })
    const keep = { 'actor:2': { phase: 'keep' as const, seconds: 4, hurt: false } }
    actors.begin({ ...view([]), entities: [walker(0)], turned: keep }, 1)
    place(actors, walker(0))
    actors.begin({ ...view([]), entities: [walker(0.3)], turned: keep }, 1.1)
    const pacer = place(actors, walker(0.3))
    expect(pacer.root.userData).toMatchObject({ packFocus: true, packSide: expect.any(Number) })
    // Round seventeen (R162 (2), art/second-fight's watcherGaze): it carries the watcher's eyes, not the ordinary pair.
    expect(actors.pairs().map((p) => p.watcher === true)).toEqual([true])
    // Running from you (its body to -Z), each of the pair looks back over its shoulder at you, and its eyes are on you.
    // Round eighteen (round seventeen's twelve staged wounds: at 24 m "the flash and then an empty night"): the hurt one too.
    const runner = { ...animal('actor:6', 'animal.velociraptor', 0.5, -9, Math.PI, 'run'), clipTime: 0 }
    actors.begin({ ...view([]), entities: [runner], turned: { 'actor:6': { phase: 'run', seconds: 1, hurt: false } } }, 4)
    expect(skullYaw(place(actors, runner)).z).toBeGreaterThan(Math.cos((EYES.facingDegrees * Math.PI) / 180))
    expect(actors.pairs().map((p) => p.watcher === true)).toEqual([true])
    const limper = { ...runner, clip: 'limpRun' as const }
    actors.begin({ ...view([]), entities: [limper], turned: { 'actor:6': { phase: 'run', seconds: 1, hurt: true } } }, 4.1)
    expect(skullYaw(place(actors, limper)).z).toBeGreaterThan(Math.cos((EYES.facingDegrees * Math.PI) / 180))
    expect(actors.pairs()).toHaveLength(1)
    // Round eighteen (TURNED_READ.pace; round seventeen's frames: followers walking back at you looked square aside, no eyes,
    // for more than six seconds): a follower walking straight at you walks with its head and eyes on you, not in her pace.
    const comer = (z: number) => ({ ...animal('actor:12', 'animal.velociraptor', 0, z, 0, 'walk'), clipTime: 0.3 })
    const keeps = { 'actor:12': { phase: 'keep' as const, seconds: 4, hurt: false } }
    actors.begin({ ...view([]), entities: [comer(-25)], turned: keeps }, 6)
    place(actors, comer(-25))
    actors.begin({ ...view([]), entities: [comer(-24.7)], turned: keeps }, 6.1)
    const coming = place(actors, comer(-24.7))
    expect(skullYaw(coming).z).toBeGreaterThan(Math.cos((EYES.facingDegrees * Math.PI) / 180))
    expect(actors.pairs().map((p) => p.watcher === true)).toEqual([true])
    // Rising 16 m off: Astra's rise, its long step toward you kept through the warning, and back to the rules' place coming in.
    const riser = { ...animal('actor:8', 'animal.velociraptor', 0, -16, 0, 'warn'), clipTime: 1 }
    const rising = (phase: 'rise' | 'in', seconds: number) => {
      actors.begin({ ...view([]), entities: [riser], turned: { 'actor:8': { phase, seconds, hurt: false } } }, 5 + seconds)
      return -place(actors, riser).root.position.z
    }
    expect(rising('rise', 0)).toBeCloseTo(16)
    expect(rising('rise', 2)).toBeCloseTo(16 - riseAdvance('animal.velociraptor', 1))
    expect(rising('in', TURNED_READ.rise.inSeconds + 0.01)).toBeCloseTo(16)
    // Its mate dead 1.5 m to its right (+X as it faces you): it mourns facing you, its side toward the body.
    const body = animal('actor:9', 'animal.velociraptor', -1.5, -16, 0, 'death')
    actors.begin({ ...view([]), entities: [riser, body], turned: { 'actor:8': { phase: 'rise', seconds: 1, hurt: false, mourns: 'actor:9' } } }, 9)
    const mourner = place(actors, riser)
    expect(mourner.root.userData.packSide).toBe(-1)
    expect(Math.abs(mourner.root.rotation.y)).toBeLessThan(1e-6)
    expect(-mourner.root.position.z).toBeCloseTo(16)
  })

  // Round nineteen, steps 1 and 3 (R167 (1): "the pair stands in the frame, turns, and its eyes go out"; lane/pack's `gone`
  // turns the rules' facing from you in one tick, and round eighteen drew that tick as a snap, its eyes gone on the same
  // frame; art/night-turns' `giveUp` and `lookBack`).
  it('turns one that has given you up from you in Astra\'s give-up where it stood, its eyes out by her frame 18, and it looks back once going', () => {
    const actors = createActors()
    // Standing 10 m ahead, given up (`quit`): its eyes on you, the watcher's pair.
    const stand = { ...animal('actor:30', 'animal.velociraptor', 0, -10, 0, 'idle'), clipTime: 0 }
    for (const t of [0, 0.1, 0.2]) {
      actors.begin({ ...view([{ key: 'actor:30', kind: 'look' }]), entities: [stand], turned: { 'actor:30': { phase: 'quit', seconds: 2 + t, hurt: false } } }, 20 + t)
      place(actors, stand)
    }
    expect(actors.pairs().map((p) => p.watcher === true)).toEqual([true])
    // Then it goes: the rules face it from you (-Z), stand it WOUND.goneTurnSeconds and walk it home at 3 m/s.
    const eyes: [number, number][] = []
    let turning = 0
    for (let t = 0; t <= 4; t += 1 / 30) {
      const z = -10 - 3 * Math.max(0, t - 0.9)
      const going = { ...animal('actor:30', 'animal.velociraptor', 0, z, Math.PI, z === -10 ? 'idle' : 'walk'), clipTime: 0 }
      actors.begin({ ...view([]), entities: [going], turned: { 'actor:30': { phase: 'gone', seconds: t, hurt: false } } }, 20.3 + t)
      const a = place(actors, going)
      eyes.push([t, actors.pairs().length])
      if (t < 0.79) {
        // Where it stood and as it stood, the turn the clip's own.
        expect(Math.hypot(a.root.position.x, a.root.position.z + 10)).toBeLessThan(1e-9)
        expect(Math.abs(a.root.rotation.y)).toBeLessThan(1e-9)
        turning++
      } else if (t > 0.85) expect(Math.abs(Math.cos(a.root.rotation.y) + 1)).toBeLessThan(1e-6)
    }
    expect(turning).toBeGreaterThan(20)
    const at = (t: number) => eyes.find(([s]) => s >= t - 1e-9)![1]
    // Its eyes on you through her frame 15 of the turn and out by 18, then out as it walks.
    expect(at(10 / 30)).toBe(1)
    expect(at(19 / 30)).toBe(0)
    expect(at(1.2)).toBe(0)
    // Two whole steps home (3 m), it looks back at you once: its eyes on you again, then out.
    const back = eyes.filter(([t, n]) => t > 1.5 && n === 1)
    expect(back.length).toBeGreaterThan(3)
    expect(back[0]![0]).toBeLessThan(0.9 + 3 / 3 + 0.6)
    expect(at(4)).toBe(0)
  })

  // Round eighteen (art/night-bodies' watchYaw; round seventeen's twelve staged wounds: which of the pair was hurt read in 0 of
  // 12): the whole one standing watch looks over its shoulder at its hurt mate now and then, its eyes off you, then back.
  it('turns the whole follower\'s head to its hurt mate now and then, its eyes off you meanwhile', () => {
    const actors = createActors()
    const skull = (a: AssetInstance) => {
      a.root.updateMatrixWorld(true)
      const head = a.root.getObjectByName('skull')!
      return new Vector3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new (a.root.quaternion.constructor as typeof import('three').Quaternion)())).setY(0).normalize()
    }
    // It stands 16 m ahead facing you; its hurt mate stands 6 m behind it and 3 m to its right (+X).
    const whole = { ...animal('actor:20', 'animal.velociraptor', 0, -16, 0, 'idle'), clipTime: 0 }
    const hurt = { ...animal('actor:21', 'animal.velociraptor', 3, -22, 0, 'limp'), clipTime: 0 }
    const turned = { 'actor:20': { phase: 'keep' as const, seconds: 5, hurt: false }, 'actor:21': { phase: 'keep' as const, seconds: 5, hurt: true } }
    const toMate = new Vector3(3, 0, -6).normalize()
    let atMate = 0
    let onYou = 0
    for (let t = 0; t < TURNED_READ.mate.everySeconds; t += 0.1) {
      actors.begin({ ...view([]), entities: [whole, hurt], turned }, 30 + t)
      const a = place(actors, whole)
      const eyes = actors.pairs().length
      if (skull(a).dot(toMate) > Math.cos(Math.PI / 6)) {
        atMate++
        expect(eyes).toBe(0)
      } else if (eyes === 1) onYou++
    }
    expect(atMate).toBeGreaterThan(5)
    expect(onYou).toBeGreaterThan(10)
  })

  // Found playing (lane/actors, seed 2 careful, r8-p-c14): the tick a dilophosaurus' leap landed, the member
  // killed it and it was drawn standing dead 1.2 m from the eye, so the frame was the inside of its head.
  // R123: the scene holds about two seconds of the rules' clock: the leaper stays on him through the hold, and he goes down by its end.
  // Round seven's own frames (r7/03, 28 to 56) and round eight's before-frames (compact 5502, 46 to 70): a second raptor
  // warning close in your face hid the man dying for you for most of his scene.
  it('moves any other animal out of the line to the man for his scene, and leaves the one on him on that line', () => {
    const actors = createActors()
    const man = animal('member:2', 'person.detail', 0, -3.5, 0, 'death')
    const other = animal('actor:3', 'animal.velociraptor', 0.1, -1.2, 0, 'warn')
    const on = animal('actor:7', 'animal.velociraptor', 0, -4.5, 0, 'eat')
    const offLine = (seconds: number | null) => {
      const v = { ...view([]), entities: [man, other, on], ...(seconds === null ? {} : { intercept: { member: 'member:2', by: 'actor:7', seconds } }) }
      actors.begin(v, seconds ?? 0)
      const a = place(actors, other)
      const b = place(actors, on)
      const angle = (p: { x: number; z: number }) => Math.abs(Math.atan2(p.x, -p.z))
      return { other: angle(a.root.position), gap: Math.hypot(a.root.position.x, a.root.position.z), on: b.root.position.clone() }
    }
    const none = offLine(null)
    expect(none.other).toBeLessThan(0.1)
    const during = offLine(1)
    const half = Math.atan2(assetSpec('animal.velociraptor').size[2] / 2, during.gap)
    expect(during.other).toBeGreaterThanOrEqual((GIVE_WAY.degrees * Math.PI) / 180 + half - 1e-6)
    // Round eighteen: it stands back along its line as far as the rules hold it (SCENE_HOLD.standMetres).
    expect(during.gap).toBeCloseTo(SCENE_HOLD.standMetres)
    // The one on him is the scene's (save.ts), leaping on the line from you to him: never stepped aside.
    expect(Math.abs(Math.atan2(during.on.x, -during.on.z))).toBeLessThan(0.05)
    // Back where the rules stand it once his scene is over.
    expect(offLine(WITNESS.holdUntilSeconds + WITNESS.outSeconds).other).toBeLessThan(0.1)
  })

  // Round fifteen's frames (.audit/r15/frames/save-sprawling-0/038.png, lane/actors): in sprawling's saveAhead a second
  // dilophosaurus "stands in your face on the right for the whole scene", which reads as the next hit and not as a rescue.
  it('stands any other animal of the scene back from you, out of the middle of your look, turned to the man, its eyes off you', () => {
    const actors = createActors()
    // You at the origin looking along -Z; he falls 9 m off, 20 degrees to your left; the other warns 1.5 m off, just right of the middle.
    const man = animal('member:2', 'person.detail', -3.1, -8.5, 0, 'death')
    const at = { x: 0.3, z: -1.47 }
    const other = animal('actor:3', 'animal.dilophosaurus', at.x, at.z, Math.atan2(-at.x, -at.z), 'warn')
    const on = animal('actor:7', 'animal.dilophosaurus', -3.4, -9.4, 0, 'attack')
    const drawn = (seconds: number | null) => {
      const v = { ...view([{ key: 'actor:3', kind: 'marked' }]), entities: [man, other, on], ...(seconds === null ? {} : { intercept: { member: 'member:2', by: 'actor:7', seconds } }) }
      actors.begin(v, seconds ?? 0)
      const a = place(actors, other)
      const p = a.root.position
      const toHim = Math.atan2(man.at.x - p.x, man.at.z - p.z)
      return { gap: Math.hypot(p.x, p.z), right: Math.atan2(p.x, -p.z), offHim: Math.abs(Math.atan2(Math.sin(a.root.rotation.y - toHim), Math.cos(a.root.rotation.y - toHim))), eyes: actors.pairs().length }
    }
    // Drawn eased back from your eye (approachFace).
    const before = drawn(null)
    expect(before.eyes).toBe(1)
    const during = drawn(1)
    const half = Math.atan2(Math.max(...assetSpec('animal.dilophosaurus').size.filter((_, i) => i !== 1)) / 2, during.gap)
    expect(during.gap).toBeCloseTo(Math.max(before.gap, SCENE_HOLD.standMetres))
    expect(during.right).toBeGreaterThanOrEqual((SCENE_HOLD.middleDegrees * Math.PI) / 180 + half - 1e-6)
    expect(during.offHim).toBeLessThan(0.05)
    expect(during.eyes).toBe(0)
    // Back where the rules stand it, eyes on you, once his scene is over.
    const after = drawn(WITNESS.holdUntilSeconds + WITNESS.outSeconds)
    expect(after.gap).toBeCloseTo(before.gap)
    expect(after.eyes).toBe(1)
  })

  // 05 rule 3: "When a window closes, a man steps in, in view, and dies taking the raptor with him." He was found already
  // standing at his place, falling: he comes from beside you into the frame, and is never where your eye is.
  // R140, the owner's ruling of 2026-12-19: "there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps on
  // him instead. Both die." Astra's art/guard draws it (saveSide, saveShoulder, saveAhead, each mirrored); the view never turns.
  it('plays the man who saves you as the art draws it, in front of you from where you stood, and keeps both bodies where it left them for the night', () => {
    // You at the origin looking along -Z (yaw 0), the frame 41 degrees either side; the rules lay him 3.5 m ahead.
    const inFrame = (p: Vector3) => p.z < 0 && Math.abs(Math.atan2(p.x, -p.z)) < (41 * Math.PI) / 180
    const ends = new Map<string, Vector3>()
    const scenes = (['saveSide', 'saveShoulder', 'saveAhead'] as const).flatMap((clip) => [false, true].map((mirror) => ({ kind: 'pack', hunter: 'animal.velociraptor', clip, mirror, fits: true }) as const))
    for (const [id, scene] of scenes.entries()) {
      const actors = createActors()
      const { clip, mirror } = scene
      // The rules lay him where the scene leaves him, from where you stood and looked in its first half second.
      const laid = saveDownAt(scene, { x: 0, z: 0 }, 0).man
      const body = (seconds: number, clipName: EntityView['clip'] = 'death') => ({ ...animal(`member:${id}`, 'person.detail', laid.at.x, laid.at.z, laid.facing + Math.PI, clipName), clipTime: seconds })
      const raptorAt = animal('actor:7', 'animal.velociraptor', 0, -1.2, 0, 'death')
      const man = place(actors, body(0))
      const raptor = place(actors, raptorAt)
      let begun = false
      const stage = (seconds: number, yaw = 0, inScene = true, clipName: EntityView['clip'] = 'death') => {
        const entities = [body(seconds, clipName), raptorAt]
        // The rules' event comes in the scene's first frame only.
        const started = begun ? {} : { guardSave: { member: `member:${id}`, by: 'actor:7', scene } }
        begun = true
        actors.begin({ ...view([]), entities, camera: { ...view([]).camera, yaw }, ...started, ...(inScene ? { intercept: { member: `member:${id}`, by: 'actor:7', seconds } } : {}) }, seconds)
        man.root.position.set(0, 0, -3.5)
        raptor.root.position.set(0, 0, -1.2)
        actors.placed(raptorAt, raptor)
        actors.placed(entities[0]!, man)
        return { man: man.root.position.clone(), raptor: raptor.root.position.clone(), eyes: actors.pairs().length }
      }
      const { down } = saveBeats[clip]
      // On you before the shot, in the frame, its eyes gone as the scene takes it.
      const first = stage(0.1)
      expect(inFrame(first.raptor), clip).toBe(true)
      expect(Math.hypot(first.raptor.x, first.raptor.z)).toBeLessThan(3 + GUARD_SCENE.frame[clip].ahead)
      expect(first.eyes).toBe(0)
      // Turning the view after his shot does not carry the scene with it.
      const mid = windUp + (saveBeats[clip].meet + down) / 2
      const still = stage(mid)
      const turned = stage(mid, 1.2)
      expect(turned.man.distanceTo(still.man)).toBeLessThan(1e-9)
      expect(turned.raptor.distanceTo(still.raptor)).toBeLessThan(1e-9)
      // Both down in front of you, and lying there after the scene's clock is gone.
      const end = stage(windUp + down)
      expect(inFrame(end.man) && inFrame(end.raptor), clip).toBe(true)
      const later = stage(60, 0, false)
      expect(later.man.distanceTo(end.man)).toBeLessThan(1e-6)
      expect(later.raptor.distanceTo(end.raptor)).toBeLessThan(1e-6)
      ends.set(`${clip}${mirror ? ' mirrored' : ''}`, end.man)
      // A reload back past his death undoes it: the raptor is where the rules stand it again.
      expect(stage(61, 0, false, 'idle').raptor.distanceTo(new Vector3(0, 0, -1.2))).toBeLessThan(1e-9)
    }
    // Six ways down: three scenes, each also from the right.
    expect(ends.size).toBe(6)
    // Round fifteen: from your left (as they mostly come) he falls left of the middle, clear of your rifle on the right; from
    // your right, right of it (he keeps to his side of your look, GUARD_SCENE.frame).
    for (const clip of ['saveSide', 'saveAhead']) {
      expect(Math.atan2(ends.get(clip)!.x, -ends.get(clip)!.z), clip).toBeLessThan((-2 * Math.PI) / 180)
      expect(Math.atan2(ends.get(`${clip} mirrored`)!.x, -ends.get(`${clip} mirrored`)!.z), clip).toBeGreaterThan((2 * Math.PI) / 180)
    }
  })

  // Round fifteen (gameplay's guardSaves.striker; the brief: "the scene opens on the striker where guardSaves[].striker says it
  // stands"): one not drawn the frame before begins where the rules say it stood, facing you, not on Astra's mark.
  it('begins the scene on its striker where the rules say it stood when it was not drawn the frame before', () => {
    const actors = createActors()
    // Round twenty: saveAhead, as the side rescue is also stood clear of the lens along its scene's look (clearSaveSide).
    const scene = { kind: 'pack', hunter: 'animal.velociraptor', clip: 'saveAhead', mirror: false, fits: true } as const
    const stood = { x: 0.9, y: 0, z: -1.6 }
    const man = { ...animal('member:1', 'person.detail', 0, -3.5, 0, 'death'), clipTime: 0.05 }
    // The rules have it dead elsewhere already (diesWith), and it was never drawn before this frame.
    const raptor = animal('actor:7', 'animal.velociraptor', -2, -6, 0, 'death')
    actors.begin({ ...view([]), entities: [man, raptor], guardSave: { member: 'member:1', by: 'actor:7', scene, striker: stood }, intercept: { member: 'member:1', by: 'actor:7', seconds: 0.05 } }, 0.05)
    place(actors, man)
    const a = place(actors, raptor)
    // Round nineteen (GUARD_SCENE.struck.standMetres): from there, on its line from your eye, already stepping back off you.
    const gap = Math.hypot(a.root.position.x, a.root.position.z)
    expect(Math.abs(a.root.position.x * stood.z - a.root.position.z * stood.x)).toBeLessThan(1e-6)
    expect(gap).toBeGreaterThanOrEqual(Math.hypot(stood.x, stood.z) - 1e-9)
    // A twentieth of a second in it has gone a few centimetres of the head's reach and more back (save.ts reachOf), not a step.
    expect(gap).toBeLessThan(Math.hypot(stood.x, stood.z) + 0.2)
    // Facing you (Three's yaw turns +Z onto the eye at the origin).
    const toYou = Math.atan2(0 - stood.x, 0 - stood.z)
    expect(Math.abs(Math.atan2(Math.sin(a.root.rotation.y - toYou), Math.cos(a.root.rotation.y - toYou)))).toBeLessThan(1e-6)
  })

  // Round twelve (stranger P, breach-p: "four guards died for me, and only once did I see the guard arrive before he died").
  it('brings the man in from the side of the frame where you look before the raptor turns on him, turning or not', () => {
    const inFrame = (p: Vector3, yaw: number) => {
      const v = p.clone().applyAxisAngle(new Vector3(0, 1, 0), -yaw)
      return v.z < 0 && Math.abs(Math.atan2(v.x, -v.z)) < (38 * Math.PI) / 180
    }
    for (const clip of ['saveSide', 'saveAhead'] as const)
      for (const mirror of [false, true])
        for (const turn of [0, 0.9, -0.9]) {
          const actors = createActors()
          const scene = { kind: 'pack', hunter: 'animal.velociraptor', clip, mirror, fits: true } as const
          const body = (seconds: number, yaw = 0) => { const { at, facing } = saveDownAt(scene, { x: 0, z: 0 }, yaw).man; return { ...animal('member:1', 'person.detail', at.x, at.z, facing + Math.PI, 'death'), clipTime: seconds } }
          const raptorAt = animal('actor:7', 'animal.velociraptor', 0, -1.2, 0, 'death')
          const man = place(actors, body(0))
          const raptor = place(actors, raptorAt)
          const stage = (seconds: number, yaw: number, first = false) => {
            actors.begin({ ...view([]), entities: [body(seconds, yaw), raptorAt], camera: { ...view([]).camera, yaw }, ...(first ? { guardSave: { member: 'member:1', by: 'actor:7', scene } } : {}), intercept: { member: 'member:1', by: 'actor:7', seconds } }, seconds)
            actors.placed(raptorAt, raptor)
            actors.placed(body(seconds, yaw), man)
            return { man: man.root.position.clone(), raptor: raptor.root.position.clone() }
          }
          // Hit looking ahead; then, before his shot, the look turns (or not) and stays.
          const atHit = stage(0, 0, true).raptor
          stage(0.3, turn)
          // Round thirteen (R154): the raptor stays where it struck until his shot, wherever you look (save.ts fromStruck);
          // he is in the frame you now look along before it turns, on his side. Round nineteen: stepped back off you on its line
          // until its head stands GUARD_SCENE.struck.standMetres from your eye.
          const stepped = stage(0.45, turn).raptor
          // Round twenty (art/night-reads): the side rescue's is also stood clear of the lens along its scene's look (clearSaveSide).
          if (clip !== 'saveSide') expect(Math.abs(stepped.x * atHit.z - stepped.z * atHit.x), `${clip} ${mirror} ${turn}`).toBeLessThan(1e-6)
          expect(Math.hypot(stepped.x, stepped.z), `${clip} ${mirror} ${turn}`).toBeGreaterThan(Math.hypot(atHit.x, atHit.z) + 0.5)
          const arriving = stage(windUp + 0.2, turn).man.applyAxisAngle(new Vector3(0, 1, 0), -turn)
          expect(inFrame(arriving, 0), `${clip} ${mirror} ${turn}`).toBe(true)
          expect(Math.sign(arriving.x), `${clip} ${mirror} ${turn}`).toBe(mirror ? 1 : -1)
          // And both lie in that frame when down.
          const end = stage(windUp + saveBeats[clip].down, turn)
          expect(inFrame(end.man, turn) && inFrame(end.raptor, turn), `${clip} ${mirror} ${turn}`).toBe(true)
        }
  })

  // Found staging the big one's scene (round eleven): in the sprawling and exposed parks the big one is an alpha raptor, which
  // the rules stun and stand up again; the pack's scene kept it for the night, so striking again it would be drawn lying dead.
  it('hands a stunned raptor big one back to the rules as they stand it up', () => {
    const actors = createActors()
    const scene = guardSceneOf({ member: memberId(1), from: 'left', clear: { left: 20, right: 20, ahead: 20, behind: 20 }, stunSeconds: SAVE.stunSeconds }, 'animal.velociraptor')!
    const big = { ...animal('headline', 'animal.velociraptor', 4, -20, 0, 'attack'), scale: 1.4 }
    const man = place(actors, { ...animal('member:1', 'person.detail', 0, -3.5, 0, 'death'), clipTime: 0 })
    const beast = place(actors, big)
    const stage = (seconds: number, first = false) => {
      actors.begin({ ...view([]), entities: [{ ...animal('member:1', 'person.detail', 0, -3.5, 0, 'death'), clipTime: seconds }, big], ...(first ? { guardSave: { member: 'member:1', by: 'headline', scene } } : {}) }, seconds)
      beast.root.position.set(4, 0, -20)
      actors.placed(big, beast)
      actors.placed({ ...animal('member:1', 'person.detail', 0, -3.5, 0, 'death'), clipTime: seconds }, man)
      return beast.root.position.clone()
    }
    stage(0.1, true)
    expect(stage(10).distanceTo(new Vector3(4, 0, -20))).toBeGreaterThan(1)
    // (Its scene began at 0.1 s on the frame clock.)
    stage(SAVE.stunSeconds + SAVE.riseSeconds + 0.12)
    expect(stage(SAVE.stunSeconds + SAVE.riseSeconds + 1).distanceTo(new Vector3(4, 0, -20))).toBeLessThan(1e-9)
  })

  // Look's ask (asks/actors.md 03:32Z): his muzzle flash (saveFlash) needs his posed instance on the frame of each shot.
  it('hands look the man on the frame his scene crosses each of his shots, once each, and none for a shot past when the page opened', () => {
    const fired = (scene: GuardScene, asset: AssetName, member: string, from: number, frames: number) => {
      const actors = createActors()
      const at: number[] = []
      for (let i = 0; i <= frames; i++) {
        const seconds = from + i / 30
        const entities = [{ ...animal(member, 'person.detail', 0, -3.5, 0, 'death'), clipTime: seconds }, animal('actor:7', asset, 0, -1.2, 0, 'idle')]
        // A page opened inside the scene has no event of it; a scene begun from the rules' event has it in its first frame.
        const started = i === 0 && from === 0 ? { guardSave: { member, by: 'actor:7', scene } } : {}
        actors.begin({ ...view([]), entities, ...started, intercept: { member, by: 'actor:7', seconds } }, seconds)
        place(actors, entities[1]!)
        const man = place(actors, entities[0]!)
        const shots = actors.shots()
        if (shots.length) at.push(seconds)
        expect(shots.every((s) => s === man)).toBe(true)
      }
      return at
    }
    // Each frame that fired is the first at or past his shot, the art's wind-up and its second shot where it has one.
    const near = (at: number[], beats: number[]) => {
      expect(at.length).toBe(beats.length)
      at.forEach((t, i) => {
        expect(t - beats[i]!).toBeGreaterThanOrEqual(-1e-9)
        expect(t - beats[i]!).toBeLessThan(1 / 30 + 1e-9)
      })
    }
    for (const clip of ['saveSide', 'saveShoulder', 'saveAhead'] as const) {
      const again = saveBeats[clip].again
      near(fired({ kind: 'pack', hunter: 'animal.velociraptor', clip, mirror: false, fits: true }, 'animal.velociraptor', 'member:0', 0, 120), again === null ? [windUp] : [windUp, windUp + again])
    }
    near(fired({ kind: 'stun', species: 'animal.triceratops', mirror: true, fits: true, holdSeconds: 16 }, 'animal.triceratops', 'member:1', 0, 120), [windUp, windUp + stunBeats.again])
    // A page opened at 1.2 s into a saveSide scene: both shots are past (and no scene is drawn without the rules' event).
    expect(fired({ kind: 'pack', hunter: 'animal.velociraptor', clip: 'saveSide', mirror: false, fits: true }, 'animal.velociraptor', 'member:0', 1.2, 60)).toEqual([])
  })

  // The owner's Addendum 15 (2026-12-19): "Larger threats are stunned and damaged but not killed." Astra's art/stun draws it.
  // Sound (asks/actors.md 03:40Z (3)): the rules' stun runs SAVE.stunSeconds and its rise from the hit; the art's fall, hold
  // and rise ran 3.15 s longer, so the animal was the scene's for 3 s after the rules had it on its feet.
  it('plays the man who saves you from a large animal as the art draws it: it throws or tramples him, falls, breathes through the rules\' stun, rises and is its own again as the rules\' stun ends', () => {
    const inFrame = (p: Vector3) => p.z < 0 && Math.abs(Math.atan2(p.x, -p.z)) < (41 * Math.PI) / 180
    for (const asset of ['animal.triceratops', 'animal.stegosaurus', 'animal.diplodocus', 'animal.apex'] as const) {
      const actors = createActors()
      const body = (seconds: number) => ({ ...animal('member:1', 'person.detail', 0, -3.5, 0, 'death'), clipTime: seconds })
      const rules = animal('actor:9', asset, 4, -20, 0, 'idle')
      const man = place(actors, body(0))
      const beast = place(actors, rules)
      const clips: string[] = []
      const pose = beast.setPose.bind(beast)
      beast.setPose = (clip, t) => (clips.push(clip), pose(clip, t))
      const scene = guardSceneOf({ member: memberId(1), from: 'left', clear: { left: 20, right: 20, ahead: 20, behind: 20 }, stunSeconds: SAVE.stunSeconds }, asset)!
      let begun = false
      const stage = (seconds: number, inScene = true) => {
        const entities = [body(seconds), rules]
        const started = begun ? {} : { guardSave: { member: 'member:1', by: 'actor:9', scene } }
        begun = true
        actors.begin({ ...view([]), entities, ...started, ...(inScene ? { intercept: { member: 'member:1', by: 'actor:9', seconds } } : {}) }, seconds)
        man.root.position.set(0, 0, -3.5)
        beast.root.position.set(4, 0, -20)
        clips.length = 0
        actors.placed(rules, beast)
        actors.placed(entities[0]!, man)
        return { man: man.root.position.clone(), beast: beast.root.position.clone(), clip: clips.at(-1) }
      }
      // On you before the shot, in the frame, near; the man is not in the frame.
      const first = stage(0.1)
      expect(first.clip, asset).toBe('stunFall')
      expect(inFrame(first.beast), asset).toBe(true)
      expect(Math.hypot(first.beast.x, first.beast.z)).toBeLessThan(10 + GUARD_SCENE.frame.stun.ahead)
      // Round twelve (stranger P): he comes into the frame from its side before it turns on him.
      expect(inFrame(stage(windUp + 0.1).man), asset).toBe(true)
      // Down: both in front of you; it lies breathing through the stun, the man where the scene left him.
      const down = stage(windUp + stunBeats.down)
      expect(inFrame(down.man) && inFrame(down.beast), asset).toBe(true)
      const held = stage(SAVE.stunSeconds / 2 + 2, false)
      expect(held.clip).toBe('stunHold')
      expect(held.beast.distanceTo(down.beast)).toBeLessThan(1e-6)
      expect(stage(SAVE.stunSeconds + 0.5, false).clip).toBe('stunRise')
      // Risen as the rules' stun and rise end, it is the rules' again; he still lies where the scene left him.
      const rising = stage(SAVE.stunSeconds + SAVE.riseSeconds - 0.05, false)
      expect(rising.clip).toBe('stunRise')
      expect(rising.beast.distanceTo(down.beast)).toBeLessThan(1e-6)
      // The frame its rise ends poses its last; from the next it is the rules'.
      stage(SAVE.stunSeconds + SAVE.riseSeconds + 0.02, false)
      const after = stage(SAVE.stunSeconds + SAVE.riseSeconds + 0.05, false)
      expect(after.beast.distanceTo(new Vector3(4, 0, -20)), asset).toBeLessThan(1e-9)
      expect(after.man.distanceTo(down.man)).toBeLessThan(1e-6)
    }
  })

  // Round three, step 5: a large one you walk near turns its head to follow you, so going round it is a decision.
  it('turns a large plant-eater\'s head to follow you when you come near, and not when it charges or is far off', () => {
    const offYou = (x: number, z: number, facing: number, clip: EntityView['clip'], asset: AssetName = 'animal.triceratops') => {
      const actors = createActors()
      actors.begin(view([]), 0)
      const a = place(actors, animal('actor:3', asset, x, z, facing, clip))
      a.root.updateMatrixWorld(true)
      // Which way its neck carries its head, from the withers, against the way to you.
      const withers = a.root.getObjectByName('neck')!.getWorldPosition(new Vector3())
      const head = a.root.getObjectByName('head')!.getWorldPosition(new Vector3())
      const d = Math.atan2(head.x - withers.x, head.z - withers.z) - Math.atan2(-withers.x, -withers.z)
      return Math.abs((Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI)
    }
    // Side on to you 12 m off, its body facing +Z, its neck carried 90 degrees or more off you: it comes
    // round toward you (WATCH.maxDegrees between neck and head; the neck carries a part of it).
    for (const clip of ['idle', 'walk', 'warn'] as const) expect(offYou(12, 0, 0, clip)).toBeLessThan(offYou(45, 0, 0, clip) - 30)
    for (const asset of ['animal.stegosaurus', 'animal.diplodocus'] as const) expect(offYou(-12, 0, 0, 'idle', asset)).toBeLessThan(offYou(-45, 0, 0, 'idle', asset) - 30)
    // Far off, or charging, it keeps its own heading.
    expect(offYou(45, 0, 0, 'idle')).toBeGreaterThan(80)
    expect(offYou(12, 0, 0, 'charge')).toBeGreaterThan(80)
  })

  // Stranger F (notes/play/breach-f/079.jpg): "I walked into one's head". The rules give an animal no room, so the drawing gives ground.
  it('never stands the eye inside an animal: one you walk into is drawn moved straight away from you until you stand outside it', () => {
    const actors = createActors()
    actors.begin(view([]), 0)
    const inside = (a: AssetInstance, asset: AssetName) => {
      const [w, , l] = assetSpec(asset).size
      const p = a.root.worldToLocal(new Vector3(0, 0, 0))
      return Math.abs(p.x) < w / 2 && Math.abs(p.z) < l / 2
    }
    // Eating with its head toward you 0.9 m off, standing side on across your feet, its tail toward you.
    for (const [x, z, facing, clip] of [[0, 0.9, Math.PI, 'eat'], [0.2, 0.3, Math.PI / 2, 'idle'], [0, 1.4, 0, 'walk']] as const) {
      const a = place(actors, animal('actor:5', 'animal.velociraptor', x, z, facing, clip))
      a.root.updateMatrixWorld(true)
      expect(inside(a, 'animal.velociraptor')).toBe(false)
      // Straight away from you: on the line from you through where the rules stand it.
      expect(Math.abs(Math.atan2(a.root.position.x, a.root.position.z) - Math.atan2(x, z))).toBeLessThan(1e-6)
    }
    // One standing clear of you stays where the rules stand it.
    const clear = place(actors, animal('actor:6', 'animal.velociraptor', 0, 4, Math.PI / 2, 'idle'))
    expect(clear.root.position.distanceTo(new Vector3(0, 0, 4))).toBeLessThan(1e-9)
  })

  // Round four, step 1: "one of a waiting pack turns to you when you come inside ten metres and the others follow".
  it('turns a standing pack to you one after another as you come within reach, and not the one beyond it', () => {
    const actors = createActors()
    const yaws = (seconds: number) => {
      actors.begin(view([]), seconds)
      // Three raptors standing 8 to 9.5 m ahead, all facing away from you (+Z); a fourth 14 m off.
      return [[-1, 8], [1, 8.6], [0, 9.5], [3, 14]].map(([x, z], i) => place(actors, animal(`actor:${i}`, 'animal.velociraptor', x!, z!, 0, 'idle')).root.rotation.y)
    }
    const toYou = (x: number, z: number) => Math.atan2(-x, -z)
    const off = (yaw: number, x: number, z: number) => Math.abs(Math.atan2(Math.sin(yaw - toYou(x, z)), Math.cos(yaw - toYou(x, z))))
    const first = yaws(0)
    expect(first.every((y) => y === 0)).toBe(true)
    const t = (k: number) => k * NOTICE.followSeconds + NOTICE.turnSeconds
    // The first to be met has turned to you; the others still face away.
    const one = yaws(t(0))
    expect(off(one[0]!, -1, 8)).toBeLessThan(1e-6)
    expect(one[1]).toBe(0)
    // Then the second, then the third; the one 14 m off never turns.
    const two = yaws(t(1))
    expect(off(two[1]!, 1, 8.6)).toBeLessThan(1e-6)
    expect(two[2]).toBe(0)
    const three = yaws(t(2))
    expect(off(three[2]!, 0, 9.5)).toBeLessThan(1e-6)
    expect(three[3]).toBe(0)
  })

  // Round four, step 1: a pack warned together shares one clock, so with one LIFE they looked round as one.
  it('gives each animal of a pack on one clock its own turns of the head', () => {
    const actors = createActors()
    actors.begin(view([]), 0)
    const pack = ['actor:12', 'actor:13'].map((key, i) => {
      const e = animal(key, 'animal.velociraptor', i * 2, 12, Math.PI, 'warn')
      const a = getAsset(e.asset, assetSpec(e.asset).size, 0, 'breach')
      made.push(a)
      actors.placed(e, a)
      return a
    })
    // Over ten seconds of the one clock, how often the two heads are cocked alike.
    let alike = 0
    for (let t = 0; t < 10; t += 0.125) {
      const [a, b] = pack.map((p) => {
        p.setPose('warn', t)
        return p.root.getObjectByName('skull')!.rotation.z
      })
      if (Math.abs(a! - b!) < 0.01) alike++
    }
    expect(alike / 80).toBeLessThan(0.5)
  })

  // Round four, step 3 (R123): the raptor that struck stays on the man, eating; it should read as feeding and as the target.
  it('mantles a raptor eating over a fallen member, wings spread wider than when it eats alone, and lets it go when it leaves him', () => {
    const actors = createActors()
    // How wide it stands across its own line, wings and all.
    const span = (a: AssetInstance) => new Box3().setFromObject(a.root, true).getSize(new Vector3()).x
    actors.begin(view([]), 0)
    place(actors, { ...animal('member:2', 'person.detail', 0, 5, 0, 'death'), asset: 'person.detail', clipTime: 3 })
    const busy = place(actors, animal('actor:7', 'animal.velociraptor', 0, 6, Math.PI, 'eat'))
    const alone = place(actors, animal('actor:8', 'animal.velociraptor', 0, 14, Math.PI, 'eat'))
    expect(busy.root.userData.mantle).toBe(true)
    expect(alone.root.userData.mantle).not.toBe(true)
    expect(span(busy)).toBeGreaterThan(span(alone) + 0.05)
    // It comes on after his scene: walking, it is no longer over him.
    actors.begin(view([]), 1)
    const walking = animal('actor:7', 'animal.velociraptor', 0, 6, Math.PI, 'walk')
    busy.setPose('walk', walking.clipTime)
    actors.placed(walking, busy)
    expect(busy.root.userData.mantle).toBe(false)
  })

  // 05 rule 4: "Stay in a raptor's sight a moment and it rises, shadows you and hisses; back off and it settles." The rise
  // is the warning a player answers, so it is seen to rise, to follow you and to settle, not a jump from pose to pose.
  it('rises into its warning, turns its body after you with its head ahead, and settles back to its food over seconds', () => {
    const actors = createActors()
    const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    made.push(a)
    // As the entity layer draws it each frame: the rules' place, heading and pose, then the actors.
    const frame = (now: number, clip: EntityView['clip'], facing: number, kind?: Glint['kind'], clipTime = 1.14) => {
      const e = { ...animal('actor:0', 'animal.velociraptor', 0, 9, facing, clip), clipTime }
      a.root.position.set(0, 0, 9)
      a.root.rotation.set(0, facing, 0)
      a.setPose(clip!, e.clipTime)
      actors.begin(view(kind ? [{ key: 'actor:0', kind }] : []), now)
      actors.placed(e, a)
      a.root.updateMatrixWorld(true)
      return { yaw: a.root.rotation.y, head: new Vector3().setFromMatrixPosition(a.root.getObjectByName('skull')!.matrixWorld) }
    }
    const pose = (clip: 'eat' | 'warn' | 'idle', facing: number) => {
      const b = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
      made.push(b)
      // The same animal's own looking round and stance (LIFE, STANCE), as the actors gave it.
      Object.assign(b.root.userData, { lifeSeed: a.root.userData.lifeSeed, stance: a.root.userData.stance })
      // Where the actors drew it (one warning you is eased back from the lens).
      b.root.position.copy(a.root.position)
      b.root.rotation.set(0, facing, 0)
      b.setPose(clip, 1.14)
      b.root.updateMatrixWorld(true)
      return new Vector3().setFromMatrixPosition(b.root.getObjectByName('skull')!.matrixWorld)
    }
    // Feeding, its head down, turned 90 degrees off you.
    const away = Math.PI / 2
    let t = 0
    for (; t < 1; t += 1 / 24) frame(t, 'eat', away)
    const eating = frame(t, 'eat', away).head
    expect(eating.distanceTo(pose('eat', away))).toBeLessThan(1e-6)
    // It rises: the first frame of its warning is still low, and it stands its full warning only after RISE.riseSeconds.
    const first = frame((t += 1 / 24), 'warn', Math.PI, 'marked')
    expect(first.head.y).toBeLessThan(pose('warn', Math.PI).y - 0.2)
    // Its body has not come round at once: a walking turn, the head ahead of it.
    expect(Math.abs(first.yaw - away)).toBeLessThan(0.2)
    let risen = first
    for (const end = t + RISE.riseSeconds; t < end + 1e-9; ) risen = frame((t += 1 / 24), 'warn', Math.PI, 'marked')
    expect(risen.head.y).toBeGreaterThan(eating.y + 0.3)
    for (const end = t + 1; t < end; ) risen = frame((t += 1 / 24), 'warn', Math.PI, 'marked')
    expect(risen.yaw).toBeCloseTo(Math.PI, 6)
    expect(risen.head.distanceTo(pose('warn', Math.PI))).toBeLessThan(1e-6)
    // You back off out of its sight: its warning's clock runs back, and from that frame it stands down, watching you.
    const warned = risen.head.y
    let down = frame((t += 1 / 24), 'warn', Math.PI, 'marked', 1.1)
    for (let c = 1.1; c > 0.3; c -= 1 / 24) down = frame((t += 1 / 24), 'warn', Math.PI, 'marked', c)
    expect(down.head.y).toBeLessThan(warned - 0.2)
    // Seen again, it rises again.
    for (let c = 0.3; c < 0.8; c += 1 / 24) risen = frame((t += 1 / 24), 'warn', Math.PI, 'marked', c)
    expect(risen.head.y).toBeCloseTo(pose('warn', Math.PI).y, 1)
    // And settles: watching, then feeding, its head coming down over RISE.settleSeconds, not in a frame.
    frame((t += 1 / 24), 'idle', Math.PI, 'look')
    for (const end = t + 1; t < end; ) frame((t += 1 / 24), 'idle', Math.PI, 'look')
    const lowering = frame((t += 1 / 24), 'eat', away)
    expect(lowering.head.y).toBeGreaterThan(pose('eat', away).y + 0.1)
    let settled = lowering
    for (const end = t + RISE.settleSeconds + 1; t < end; ) settled = frame((t += 1 / 24), 'eat', away)
    expect(settled.yaw).toBeCloseTo(away, 6)
    expect(settled.head.distanceTo(pose('eat', away))).toBeLessThan(1e-6)
  })

  it('leaves spoor once at a clear broken side bay of each loose pen, never on the gate\'s edge, and lets a pushed-out grille take its bay', () => {
    const still = (key: string, asset: AssetName, x: number, z: number, facing = 0): EntityView => ({ ...animal(key, asset, x, z, facing, null) })
    // A pen from x 0 to 24, z 0 to 24: gate and a broken bay on the south edge (+Z out), broken bays north and east.
    const stills = [
      still('pen:1:gate', 'gate.pen', 12, 24, 0),
      still('pen:1:broken:south:0', 'fence.broken', 4, 24, 0),
      still('pen:1:broken:north:0', 'fence.broken', 4, 0, Math.PI),
      still('pen:1:broken:east:0', 'fence.broken', 24, 4, Math.PI / 2),
      // A palm right outside the north bay.
      still('tree:a', 'plant.areca', 4, -3),
      still('ground:a', 'ground.park', 4, -3),
    ]
    const pens = (species: 'velociraptor' | 'triceratops' | 'gallimimus', state: 'loose' | 'held' = 'loose') =>
      [{ pen: penId(1), species, state, cause: { kind: 'fence' as const, pen: penId(1) }, cells: [cellAt(0, 0)!] }]
    const raptor = spoorStills(stills, pens('velociraptor')).filter((e) => e.asset === 'prop.spoor')
    expect(raptor).toHaveLength(1)
    // Not the gate's edge, not the north bay the palm blocks: the east one, 3.3 m out.
    expect(raptor[0]).toMatchObject({ key: 'spoor:pen:1', variant: 1, at: { x: expect.closeTo(27.3), z: expect.closeTo(4) } })
    const trike = spoorStills(stills, pens('triceratops'))
    expect(trike.some((e) => e.key === 'pen:1:broken:east:0')).toBe(false)
    expect(trike.find((e) => e.asset === 'prop.spoor')).toMatchObject({ variant: 2, at: { x: 24, z: 4 } })
    // Round five, step 6 (art/morning): the keeper's lamp lies lit at each spoor, one, inside the spoor's own room.
    const lamps = trike.filter((e) => e.asset === 'prop.handlamp')
    expect(lamps).toHaveLength(1)
    expect(Math.hypot(lamps[0]!.at.x - 24, lamps[0]!.at.z - 4)).toBeLessThan(3.6)
    expect(spoorStills(stills, pens('gallimimus')).some((e) => e.asset === 'prop.spoor' || e.asset === 'prop.handlamp')).toBe(false)
    expect(spoorStills(stills, pens('velociraptor', 'held')).some((e) => e.asset === 'prop.spoor')).toBe(false)
  })

})

