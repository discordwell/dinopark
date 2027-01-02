/**
 * Addendum 15 (the owner, 2026-12-19: "Larger threats are stunned and damaged but not killed"): the rules lay a stunned
 * animal where Astra's scene lays it (src/core/guardScene.ts stunDownAt, from GUARD_SCENE.stunDown), so it rises where it fell.
 */
import { describe, expect, it } from 'vitest'
import { Object3D, Vector3, type InstancedMesh, type Mesh } from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { stageStun, stunTracks, type LargeAnimal } from '../../assets/looks/brochure/stun.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { GUARD_SCENE, STRUGGLE } from '../../core/data/look.ts'
import { guardMeets, saveDownAt, stunDownAt } from '../../core/guardScene.ts'
import type { GuardScene } from '../../contract/view.ts'
import { nearestSurface } from '../../assets/looks/brochure/save-distance.ts'
import { placeOf, placeOfLaid, playSave, struggleOf, type Save } from './save.ts'

const rig = (): AssetInstance => ({ root: new Object3D(), clips: [], setPose: () => {}, clipLength: () => 0, dispose: () => {} })

describe('a stunned animal lies where the scene lays it', () => {
  it('is where the art lays it down, for each large animal, each side and any look', () => {
    for (const species of Object.keys(stunTracks) as LargeAnimal[])
      for (const mirror of [false, true])
        for (const yaw of [0, 1.1, -2.5]) {
          const you = { x: 12, z: -30 }
          const animal = rig()
          // Drawn where the screen stands the scene (save.ts placeOf: GUARD_SCENE.frame's lean and ahead).
          const placed = placeOf({ kind: 'stun', species, mirror, fits: true, holdSeconds: 16 }, you, 0, yaw)
          stageStun(rig(), animal, species, placed.mark, placed.yaw, GUARD_SCENE.beats.saveApex.down + 5, mirror, undefined, 16)
          const down = stunDownAt(you, yaw, species, mirror)
          expect(Math.hypot(animal.root.position.x - down.at.x, animal.root.position.z - down.at.z), `${species} ${mirror}`).toBeLessThan(1e-9)
          // The rules' yaw faces -Z at 0; the drawn body's front is +Z turned by its rotation.
          const off = animal.root.rotation.y - (down.facing + Math.PI)
          expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(1e-9)
        }
  })
})

// Round thirteen (R154: the striker stands in your frame when it strikes; the brief: "the scene starts there"): measured on
// the scripted players' saves over the three parks (tools/actors/framed.ts), the animal was drawn 2.1 to 4.8 m from where it
// had struck on the scene's first frame, Astra's mark standing it a step off your eye wherever it had been.
describe('the animal of a man\'s scene begins where it struck', () => {
  const struck = { x: 3.1, y: 0.2, z: -41.4, yaw: 2.2 }
  const scenes: Extract<GuardScene, { kind: 'pack' }>[] = [
    { kind: 'pack', hunter: 'animal.velociraptor', clip: 'saveSide', mirror: true, fits: true },
    { kind: 'pack', hunter: 'animal.dilophosaurus', clip: 'saveAhead', mirror: false, fits: true },
  ]
  for (const scene of scenes)
    it(`stays there until his shot, comes to Astra's track by its leap, and never jumps (${scene.hunter} ${scene.clip})`, () => {
      const placed = placeOf(scene, { x: 2, z: -40 }, 0, 0.3)
      const base = { member: 'member:1', by: 'actor:4', scene, ...placed, start: 0, guard: rig() }
      const drawn = (seconds: number, from: typeof struck | null) => {
        const animal = rig()
        playSave({ ...base, animal, struck: from }, seconds)
        return animal.root
      }
      const atHit = drawn(0, struck)
      expect(Math.hypot(atHit.position.x - struck.x, atHit.position.z - struck.z)).toBeLessThan(1e-9)
      expect(atHit.rotation.y).toBeCloseTo(struck.yaw, 9)
      expect(drawn(GUARD_SCENE.windUp, struck).position.distanceTo(atHit.position)).toBeLessThan(1e-9)
      // By its leap it is wholly on her track.
      const leap = GUARD_SCENE.windUp + GUARD_SCENE.beats[scene.clip].leap
      expect(drawn(leap, struck).position.distanceTo(drawn(leap, null).position)).toBeLessThan(1e-9)
      // A frame at 30 a second carries it no faster than a raptor's leap (12 m/s), never the metres it jumped.
      for (let t = 0; t < leap; t += 1 / 30) expect(drawn(t + 1 / 30, struck).position.distanceTo(drawn(t, struck).position)).toBeLessThan(12 / 30)
    })

  // Round nineteen, step 5 (round eighteen's kill frames, kf0/020: the striker a metre from the eye, mouth open at you, for
  // several frames before it turns on him: "the next hit" before "the rescue").
  for (const scene of scenes)
    it(`steps back off your eye and turns its head to him from the scene's first frames (${scene.hunter} ${scene.clip})`, () => {
      const eye = { x: 2, y: 1.65, z: -40 }
      const placed = placeOf(scene, eye, 0, 0.3)
      const guard = rig()
      const onYou = { x: eye.x + Math.sin(0.3) * -1, y: 0, z: eye.z + Math.cos(0.3) * -1, yaw: 0.3 }
      const drawn = (seconds: number) => {
        const animal = getAsset(scene.hunter, assetSpec(scene.hunter).size, 0, 'breach')
        playSave({ member: 'member:1', by: 'actor:4', scene, ...placed, start: 0, guard, animal, struck: onYou, eye }, seconds)
        animal.root.updateMatrixWorld(true)
        const head = animal.root.getObjectByName('skull')!
        const ahead = new Vector3().setFromMatrixColumn(head.matrixWorld, 2)
        const at = head.getWorldPosition(new Vector3())
        const him = guard.root.position
        return { gap: Math.hypot(at.x - eye.x, at.z - eye.z), root: Math.hypot(animal.root.position.x - eye.x, animal.root.position.z - eye.z), toHim: ahead.setY(0).normalize().dot(new Vector3(him.x - at.x, 0, him.z - at.z).normalize()), toYou: ahead.setY(0).normalize().dot(new Vector3(eye.x - at.x, 0, eye.z - at.z).normalize()) }
      }
      // Round twenty (art/night-reads): the side rescue's is stood clear of the lens from its first frame (clearSaveSide).
      if (scene.clip === 'saveSide') expect(drawn(0).root).toBeGreaterThan(1)
      else expect(drawn(0).root).toBeCloseTo(1, 5)
      // Its head, not only its feet, stands back off your eye.
      const settled = drawn(GUARD_SCENE.struck.backSeconds)
      expect(settled.gap).toBeGreaterThan(GUARD_SCENE.struck.standMetres - 0.05)
      // Round twenty-one (Addendum 33 item 4; the owner's order: "a sudden gunshot and the guard runs in. The dinosaur turns and
      // jumps on him"): until his shot its head is on you; turnSeconds after it, off you, toward him. (Round nineteen turned it
      // from the hit, before anyone had fired: "the raptor gone or turning on him, then his body".)
      const before = drawn(GUARD_SCENE.windUp - 0.05)
      expect(before.toYou).toBeGreaterThan(before.toHim)
      const shot = drawn(GUARD_SCENE.windUp + GUARD_SCENE.struck.turnAfterShot + GUARD_SCENE.struck.turnSeconds)
      expect(shot.toHim).toBeGreaterThan(shot.toYou)
      expect(shot.toYou).toBeLessThan(Math.cos((60 * Math.PI) / 180))
    })
})

// Round twenty-one, step 3 (.audit/r21 exposed-0, frames 012 to 017: a dilophosaurus that struck from behind you was thrown
// through your eye by the side rescue's push and stood side-on 2 m ahead from the hit's frame, filling it; brought straight
// from behind onto her track instead, it came through the lens, ex0-after.png 013 to 018).
describe('an animal that struck from behind you is not thrown in front of you', () => {
  for (const hunter of ['animal.dilophosaurus', 'animal.velociraptor'] as const)
    it(`stays out of the frame where it struck, then comes onto the side rescue's track without a jump (${hunter})`, () => {
      const scene = { kind: 'pack', hunter, clip: 'saveSide', mirror: false, fits: true } as const
      const eye = { x: 2, y: 1.65, z: -40 }
      const yaw = 0.3
      const placed = placeOf(scene, eye, 0, yaw)
      // 1.3 m behind you, facing your back (Three's yaw: +Z its front).
      const behind = { x: eye.x + Math.sin(yaw) * 1.3, y: 0, z: eye.z + Math.cos(yaw) * 1.3, yaw: yaw + Math.PI }
      const guard = rig()
      const animal = getAsset(hunter, assetSpec(hunter).size, 0, 'breach')
      const drawn = (seconds: number) => {
        playSave({ member: 'member:1', by: 'actor:4', scene, ...placed, start: 0, guard, animal, struck: behind, eye }, seconds, eye)
        const r = animal.root.position
        animal.root.updateMatrixWorld(true)
        return { x: r.x, z: r.z, ahead: -Math.sin(yaw) * (r.x - eye.x) - Math.cos(yaw) * (r.z - eye.z), near: nearestSurface(animal.root, new Vector3(eye.x, eye.y, eye.z)) }
      }
      const atHit = drawn(0)
      expect(atHit.ahead).toBeLessThan(0)
      expect(Math.hypot(atHit.x - behind.x, atHit.z - behind.z)).toBeLessThan(0.5)
      let seen = 0
      const leap = GUARD_SCENE.windUp + GUARD_SCENE.beats.saveSide.leap
      for (let t = 0; t < leap + 0.2; t += 1 / 30) {
        const [a, b] = [drawn(t), drawn(t + 1 / 30)]
        // Where you could see it (ahead of your eye): no faster than a raptor's leap (12 m/s at 30 a second).
        if (a.ahead > 0 || b.ahead > 0) seen++
        // Round by your side, not through your eye (.audit/r21/ex0-after.png 013 to 018: its body filled the frame).
        if (a.ahead > 0) expect(a.near, `${t.toFixed(2)} s`).toBeGreaterThan(1.2)
        if (a.ahead > 0 || b.ahead > 0) expect(Math.hypot(b.x - a.x, b.z - a.z), `${t.toFixed(2)} s`).toBeLessThan(12 / 30)
      }
      // It does come round in front of you, onto her track, before it leaps.
      expect(seen).toBeGreaterThan(3)
      expect(drawn(leap).ahead).toBeGreaterThan(2)
      animal.dispose()
    })
})

// Round nineteen, step 5 (tools/actors/scene-frames.ts on exposed-0's save, a dilophosaurus' saveSide, .audit/r19/k2 frames
// 16 to 21): its head turned to the man swung its frill side-on through the lens, the nearest of it 0.3 m from the eye while
// its skull bone stood 2.4 m off.
describe('the animal of a man\'s scene keeps all its head off your eye as it turns to him', () => {
  // The exposed save's eye, where it struck and your look.
  const eye = { x: 301.564, y: 1.65, z: 48.686 }
  const struck = { x: 305.394, y: 0, z: 46.924, yaw: -1.1396 }
  for (const hunter of ['animal.velociraptor', 'animal.dilophosaurus'] as const)
    for (const clip of ['saveSide', 'saveAhead', 'saveShoulder'] as const)
      for (const mirror of [false, true])
        it(`${hunter} ${clip}${mirror ? ', from your right' : ''}`, () => {
          const scene = { kind: 'pack', hunter, clip, mirror, fits: true } as const
          const placed = placeOf(scene, eye, 0, -1.518)
          const at = new Vector3(eye.x, eye.y, eye.z)
          for (let t = GUARD_SCENE.struck.backSeconds; t <= GUARD_SCENE.windUp + GUARD_SCENE.beats[clip].leap; t += 1 / 30) {
            const animal = getAsset(hunter, assetSpec(hunter).size, 0, 'breach')
            playSave({ member: 'member:1', by: 'actor:4', scene, ...placed, start: 0, guard: rig(), animal, struck, eye }, t)
            animal.root.updateMatrixWorld(true)
            let near = Infinity
            const v = new Vector3()
            animal.root.getObjectByName('skull')!.traverse((o) => {
              const p = (o as Mesh).isMesh ? (o as Mesh).geometry.getAttribute('position') : undefined
              for (let i = 0; p !== undefined && i < p.count; i++) near = Math.min(near, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).distanceTo(at))
            })
            expect(near, `at ${t.toFixed(2)} s`).toBeGreaterThan(GUARD_SCENE.struck.standMetres - 0.5)
          }
        })
})

// Round twenty (art/night-reads, "Side rescue": the actors' fromStruck overwrote the art's placement, so its turn and folding
// frill could cross the lens): from the first sample through its takeoff every drawn point of the side rescue's animal
// stands at least 2.05 m ahead of your eye along the scene's look, both mirrors, wherever it struck.
describe('the side rescue\'s animal never crosses the lens before it leaves the ground', () => {
  const eye = { x: 301.564, y: 1.65, z: 48.686 }
  for (const hunter of ['animal.velociraptor', 'animal.dilophosaurus'] as const)
    for (const mirror of [false, true])
      it(`${hunter}${mirror ? ', from your right' : ''}`, () => {
        const scene = { kind: 'pack', hunter, clip: 'saveSide', mirror, fits: true } as const
        const placed = placeOf(scene, eye, 0, -1.518)
        const ahead = new Vector3(-Math.sin(placed.yaw), 0, -Math.cos(placed.yaw))
        // On you, a metre off your eye, square to your look.
        const struck = { x: eye.x + ahead.x, y: 0, z: eye.z + ahead.z, yaw: placed.yaw }
        for (let t = 0; t <= GUARD_SCENE.windUp + GUARD_SCENE.beats.saveSide.leap; t += 1 / 30) {
          const animal = getAsset(hunter, assetSpec(hunter).size, 0, 'breach')
          playSave({ member: 'member:1', by: 'actor:4', scene, ...placed, start: 0, guard: rig(), animal, struck, eye }, t)
          animal.root.updateMatrixWorld(true)
          let near = Infinity
          const v = new Vector3()
          animal.root.traverseVisible((o) => {
            const p = (o as Mesh).isMesh && !(o as InstancedMesh).isInstancedMesh ? (o as Mesh).geometry.getAttribute('position') : undefined
            for (let i = 0; p !== undefined && i < p.count; i++) near = Math.min(near, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).sub(new Vector3(eye.x, 0, eye.z)).setY(0).dot(ahead))
          })
          expect(near, `at ${t.toFixed(2)} s`).toBeGreaterThan(2.05 - 1e-6)
        }
      })
})

// Round fifteen (stranger T, notes/play/breach-t p1-02: "a guard in a red cap with a rifle appeared at my crosshair as I fired
// ... the man stands right on my dot: did my round hit him?"): the scene turned in toward your look ran him onto your sight's
// line before the animal had turned to him (tools/actors/framed.ts: 0.01 to 0.12 m from it in every save, the look still).
describe('the man who saves you never crosses your line of fire before the animal turns to him', () => {
  const you = { x: 2, z: -40 }
  const hunters = ['animal.velociraptor', 'animal.dilophosaurus'] as const
  for (const clip of ['saveSide', 'saveAhead', 'saveShoulder'] as const)
    for (const mirror of [false, true])
      it(`keeps his middle GUARD_SCENE.offSight off your look and off the line to the animal (${clip}${mirror ? ', from your right' : ''})`, () => {
        for (const hunter of hunters)
          for (const yaw of [0.3, -2.2])
            // The animal on you where it struck (R154: in your frame), a step off, ahead and either side.
            for (const bearing of [-0.45, 0, 0.45]) {
              const scene = { kind: 'pack', hunter, clip, mirror, fits: true } as const
              const placed = placeOf(scene, you, 0, yaw)
              const look = { x: -Math.sin(yaw), z: -Math.cos(yaw) }
              const on = { x: -Math.sin(yaw + bearing), z: -Math.cos(yaw + bearing) }
              const struck = { x: you.x + 1.3 * on.x, y: 0, z: you.z + 1.3 * on.z, yaw: yaw + bearing }
              const turns = GUARD_SCENE.windUp + GUARD_SCENE.beats[clip].leap
              for (let t = 0; t <= turns; t += 1 / 60) {
                const guard = rig()
                const animal = rig()
                playSave({ member: 'member:1', by: 'actor:4', scene, ...placed, start: 0, guard, animal, struck }, t)
                const g = { x: guard.root.position.x - you.x, z: guard.root.position.z - you.z }
                const a = { x: animal.root.position.x - you.x, z: animal.root.position.z - you.z }
                // His metres off a line from your eye along unit `d` (only ahead of you and, for the animal's, short of it).
                const off = (d: { x: number; z: number }, length: number) => {
                  const along = g.x * d.x + g.z * d.z
                  return along <= 0 || along >= length ? Infinity : Math.abs(g.x * d.z - g.z * d.x)
                }
                const far = Math.hypot(a.x, a.z)
                const what = `${hunter} yaw ${yaw} bearing ${bearing} at ${t.toFixed(2)} s`
                expect(off(look, Infinity), `${what}: off your look`).toBeGreaterThanOrEqual(GUARD_SCENE.offSight)
                expect(off({ x: a.x / far, z: a.z / far }, far), `${what}: off the line to the animal`).toBeGreaterThanOrEqual(GUARD_SCENE.offSight)
              }
            }
      })
})

// Round fifteen, step 5 (the bodies at the cut; framed.ts: the rules laid the man 4.0 to 8.8 m and the raptor 3.9 to 7.1 m from
// where the scene leaves them): core knows where each pack sequence lays both, so the rules can lay them there.
describe('the scene lays the man and the animal where core says', () => {
  for (const clip of ['saveSide', 'saveShoulder', 'saveAhead'] as const)
    for (const hunter of ['animal.velociraptor', 'animal.dilophosaurus'] as const)
      it(`for ${clip}, ${hunter}, each side and any look`, () => {
        for (const mirror of [false, true])
          for (const yaw of [0, 1.1, -2.5]) {
            const scene = { kind: 'pack', hunter, clip, mirror, fits: true } as const
            const you = { x: 12, z: -30 }
            const guard = rig()
            const animal = rig()
            const placed = placeOf(scene, you, 0, yaw)
            playSave({ member: 'member:1', by: 'actor:4', scene, ...placed, start: 0, guard, animal, struck: null }, GUARD_SCENE.windUp + GUARD_SCENE.beats[clip].down + 5)
            const down = saveDownAt(scene, you, yaw)
            // And from where they laid him the screen finds the same scene again.
            const again = placeOfLaid(scene, { at: { x: down.man.at.x, y: 0, z: down.man.at.z }, facing: down.man.facing + Math.PI }, () => 0), first = placeOf(scene, you, 0, yaw)
            expect(Math.hypot(again.mark.x - first.mark.x, again.mark.z - first.mark.z)).toBeLessThan(1e-9)
            expect(Math.abs(Math.atan2(Math.sin(again.yaw - first.yaw), Math.cos(again.yaw - first.yaw)))).toBeLessThan(1e-9)
            for (const [drawn, laid] of [[guard, down.man], [animal, down.animal]] as const) {
              expect(Math.hypot(drawn.root.position.x - laid.at.x, drawn.root.position.z - laid.at.z), `${mirror} ${yaw}`).toBeLessThan(1e-9)
              const off = drawn.root.rotation.y - (laid.facing + Math.PI)
              expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(1e-9)
            }
          }
      })
})

// Round twenty-one, step 2 (art/post-scene, "when the guard is first seen"; round twenty drew a man held unseen frozen at the
// meet): held, he and the animal fight in the kit's loop; seen, they go on from where the fight stood into his fall.
describe('a man held unseen fights on and is found fighting', () => {
  for (const clip of ['saveSide', 'saveShoulder', 'saveAhead'] as const)
    it(`loops the struggle while held and eases it into his fall once seen (${clip})`, () => {
      const scene = { kind: 'pack', hunter: 'animal.velociraptor', clip, mirror: false, fits: true } as const
      const make = (name: 'person.detail' | 'animal.velociraptor', variant: number) => getAsset(name, assetSpec(name).size, variant, 'breach')
      const save: Save = { member: 'member:1', by: 'actor:4', scene, ...placeOf(scene, { x: 2, z: -40 }, 0, 0.3), start: 10, guard: make('person.detail', 13), animal: make('animal.velociraptor', 0), struck: null }
      const meet = guardMeets(scene)
      // Both bodies' every bone, in the world.
      const pose = (held: number | undefined, now: number): number[] => {
        save.struggle = struggleOf(save, held, now)
        playSave(save, held ?? now - save.start)
        const out: number[] = []
        for (const r of [save.guard!.root, save.animal!.root]) {
          r.updateMatrixWorld(true)
          r.traverse((o) => out.push(...o.matrixWorld.elements))
        }
        return out
      }
      const differ = (a: number[], b: number[]) => a.some((x, i) => Math.abs(x - b[i]!) > 1e-4)
      // At the meet the loop stands as the scene left it; held 0.3 s and 0.6 s on, they move; a loop later, as before.
      const atMeet = pose(undefined, save.start + meet)
      expect(differ(pose(meet, save.start + meet), atMeet)).toBe(false)
      const a = pose(meet, save.start + meet + 0.3)
      expect(differ(a, atMeet)).toBe(true)
      expect(differ(pose(meet, save.start + meet + 0.6), a)).toBe(true)
      expect(differ(pose(meet, save.start + meet + 0.3 + 1.2), a)).toBe(false)
      // Seen 0.35 s into the fight (40 s after the meet): the frame after, he is still in it, the effort easing out...
      pose(meet, save.start + meet + 40.35)
      const seen = pose(meet + 0.02, save.start + meet + 40.37)
      const unheld = (since: number) => {
        const kept = save.struggle
        save.struggle = undefined
        playSave(save, meet + since)
        const out: number[] = []
        for (const r of [save.guard!.root, save.animal!.root]) {
          r.updateMatrixWorld(true)
          r.traverse((o) => out.push(...o.matrixWorld.elements))
        }
        save.struggle = kept
        return out
      }
      expect(save.struggle).toBeCloseTo(40.35, 9)
      expect(differ(seen, unheld(0.02))).toBe(true)
      // ...and past STRUGGLE.latchSeconds he falls as a fall seen as it came.
      expect(differ(pose(meet + STRUGGLE.latchSeconds + 0.01, save.start + meet + 40.6), unheld(STRUGGLE.latchSeconds + 0.01))).toBe(false)
      expect(save.struggle).toBeUndefined()
      save.guard!.dispose()
      save.animal!.dispose()
    })
})

// Played by hand on a zoo's hillside, 2026-12-23: he ran in through the air, level with the crest you stood on, and he and his rifle hung over your head as you ran on down.
it('on a hillside he and the animal are each on the ground under them', () => {
  const ground = (x: number, z: number): number => 0.2 * x - 0.1 * z
  for (const scene of [{ kind: 'pack', hunter: 'animal.velociraptor', clip: 'saveSide', mirror: true, fits: true }, { kind: 'stun', species: 'animal.triceratops', mirror: false, fits: true, holdSeconds: 16 }] as const satisfies readonly GuardScene[]) {
    const at = { x: 2, z: -40 }, flat = { guard: rig(), animal: rig() }, hill = { guard: rig(), animal: rig() }
    for (const seconds of [0.4, 1.2, 2.4]) {
      playSave({ member: 'member:1', by: 'actor:4', scene, ...placeOf(scene, at, 0, 0.3), start: 0, ...flat }, seconds)
      playSave({ member: 'member:1', by: 'actor:4', scene, ...placeOf(scene, at, ground(at.x, at.z), 0.3), start: 0, ...hill, ground }, seconds)
      for (const who of ['guard', 'animal'] as const) {
        const [f, h] = [flat[who].root.position, hill[who].root.position]
        expect(h.y - ground(h.x, h.z), `${scene.kind} ${who} ${seconds}`).toBeCloseTo(f.y, 6)
      }
    }
  }
})
