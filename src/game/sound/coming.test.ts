/**
 * Sound nine, step 3. Stranger R (docs/play/first-half-r): seven catches in the opening, "No sound at all came before any
 * of the seven catches.", and the pack's chitter "played about once a second for the whole 249 s and never changed
 * before a catch". R139 read strictly: a striker stands in your frame a second before it may strike; that second is heard
 * (the scene's `coming`, coming.ts), and the striker's chitter gives way to it.
 */
import { describe, expect, it } from 'vitest'
import type { Tick } from '../../contract/ids.ts'
import type { BreachAct, GameState } from '../../contract/game.ts'
import { advanceGame } from '../../core/game.ts'
import { nextOpeningInput } from '../../core/scripted/breachBot.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { FODDER, REACH, STRIKE_WARNING } from '../../core/data/animals.ts'
import { COMING_SOUND } from '../../core/data/sound.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { doorNight } from '../../../tools/night-lead.ts'
import { openingStrikes } from '../../../tools/sound/strikes.ts'
import { chitterHeld } from './rests.ts'
import { animalAt, sceneOf } from './scene.ts'

const night = (): BreachAct => {
  const s = doorNight('compact', 1)
  return { ...s, breach: { ...s.breach, opening: null } }
}

describe('a strike heard coming (sound nine)', () => {
  it("hears the opening's raptor coming for its whole second in your frame before every catch", () => {
    const catches = openingStrikes('compact', 1, 'glance')
    expect(catches.length).toBeGreaterThan(0)
    for (const c of catches) expect(c.coming, `${c.where} at ${c.t} s`).toBeGreaterThanOrEqual(STRIKE_WARNING.framedSeconds - 2 / TICK_HZ)
  })

  // Sound ten (round nine's own line: up to 7.5 s of the coming sound while a hunter stalked in view, 6% of a first-timer's
  // night): it belongs to the last COMING_SOUND.leadSeconds before the strike, not to the stalk or the show.
  it('hears an animal coming at you only while it stands in your frame and is within its lead of the strike, rising to it', () => {
    const s = night()
    const b = s.breach
    const a = b.actors.find((x) => x.mode !== 'dead')!
    const p = b.player.at
    // `metres` in front of you along -z, its leap's flight from there (FODDER.leapSpeed, REACH.fodderMetres).
    const before = (metres: number) => ({ x: p.x, z: p.z - metres })
    const flight = (metres: number) => (metres - REACH.fodderMetres) / FODDER.leapSpeed
    const heard = (actor: typeof a) => {
      const scene = sceneOf({ ...s, breach: { ...b, actors: b.actors.map((x) => (x.id === a.id ? actor : x)) } }, null)
      return scene.kind === 'night' ? scene.animals.find((x) => x.key === `actor:${a.id}`)?.coming : 'no night'
    }
    const framed = { seconds: 2, at: b.tick }
    // Stalking or showing itself in your frame, however long: not yet coming.
    expect(heard({ ...a, mode: 'stalk', at: before(6), framed })).toBeUndefined()
    // A lit crouch's first second (3 s to the strike): not yet; its last two, rising; the leap, all but there.
    expect(heard({ ...a, mode: 'crouch', at: before(6), timer: 3 - flight(6), framed })).toBeUndefined()
    expect(heard({ ...a, mode: 'crouch', at: before(6), timer: 1.5 - flight(6), framed })).toBeCloseTo(1 - 1.5 / COMING_SOUND.leadSeconds)
    expect(heard({ ...a, mode: 'leap', at: before(2), framed })).toBeCloseTo(1 - flight(2) / COMING_SOUND.leadSeconds)
    // R139: framed only half its second, the strike is no nearer than the other half.
    expect(heard({ ...a, mode: 'leap', at: before(1), framed: { seconds: 0.5, at: b.tick } })).toBeCloseTo(1 - (STRIKE_WARNING.framedSeconds - 0.5) / COMING_SOUND.leadSeconds)
    // Out of your frame since: its stretch is kept by the rules, but nothing is coming in it.
    expect(heard({ ...a, mode: 'crouch', at: before(6), timer: 0.2, framed: { seconds: 2, at: ((b.tick as number) - 5) as Tick } })).toBeUndefined()
    // Eating, in your frame: not coming.
    expect(heard({ ...a, mode: 'feeding', framed: { seconds: 2, at: b.tick } })).toBeUndefined()
  })

  // Sound ten (the brief's step 3: "In the tunnel, place the sound where the picture puts the animal"): the opening's
  // raptor is heard, coming or not, on the point the view draws it, every tick of a run that glances back at it.
  it("hears the opening's raptor where the view draws it, every tick", () => {
    let s: GameState = doorNight('compact', 1)
    let ticks = 0
    for (let tick = 0; tick < 30 * TICK_HZ && s.act === 'breach' && s.breach.opening !== null; tick++) {
      const b = s.breach
      let input = nextOpeningInput(s)
      input = { ...input, moveZ: input.moveZ * 0.35, moveX: input.moveX * 0.35 }
      const r = b.opening!.raptor
      if (r !== null && tick % (4 * TICK_HZ) < 1.5 * TICK_HZ) {
        const want = Math.atan2(-(r.at.x - b.player.at.x), -(r.at.z - b.player.at.z))
        input = { ...input, moveZ: 0, moveX: 0, yawDelta: Math.atan2(Math.sin(want - b.player.yaw), Math.cos(want - b.player.yaw)) }
      }
      const next = advanceGame(s, { act: 'breach', input })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      s = next.state
      const scene = sceneOf(s, null)
      const heard = scene.kind === 'room' ? scene.animals.find((a) => a.key === 'opening:raptor') : undefined
      const drawn = s.act === 'breach' ? breachView(s, []).entities.find((e) => e.key === 'opening:raptor') : undefined
      expect(heard === undefined, `${tick}`).toBe(drawn === undefined)
      if (!heard || !drawn) continue
      ticks++
      expect(Math.hypot(heard.at.x - drawn.at.x, heard.at.z - drawn.at.z), `${tick}`).toBeLessThan(1e-9)
    }
    expect(ticks).toBeGreaterThan(5 * TICK_HZ)
  })

  // Found playing (sound fifteen, tools/sound/ears.ts --strays): the raptor's run at the shutting door was played at the
  // door while the raptor was 17 m off (R182 (2): every animal sound comes from an animal).
  it("hears the raptor's run at the shutting door from where the raptor is", () => {
    let s: GameState = doorNight('compact', 1)
    const runs: { at: { x: number; z: number }; raptor: { x: number; z: number } | null }[] = []
    const seen = new Set<string>()
    for (let tick = 0; tick < 60 * TICK_HZ && s.act === 'breach' && s.breach.opening !== null; tick++) {
      const next = advanceGame(s, { act: 'breach', input: nextOpeningInput(s) })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      s = next.state
      if (s.act !== 'breach' || s.breach.opening === null) break
      const view = breachView(s, next.events)
      const cues = [...view.sounds, ...(view.opening?.moments ?? []).filter((m) => !seen.has(m.key) && seen.add(m.key)).map((m) => m.cue)]
      const r = s.breach.opening.raptor
      for (const c of cues) if (c.sound === 'animal.charge' && c.at && s.breach.opening.doorShut > 0) runs.push({ at: c.at, raptor: r ? r.at : null })
    }
    expect(runs.length).toBe(1)
    for (const run of runs) {
      expect(run.raptor).not.toBeNull()
      expect(Math.hypot(run.at.x - run.raptor!.x, run.at.z - run.raptor!.z)).toBeLessThan(1)
    }
  })

  // Found playing (sound fifteen, tools/sound/ears.ts --strays): the opening's blow on the dome and its tear had no animal
  // in the sound's scene, and the pair's roar and death at the bite stood 7 to 8 m from both, so each fell to a default
  // voice (a triceratops's feet, a raptor's death) whatever the pair was.
  it("voices the opening's blow, tear, roar and death as the animals that make them, where they are", () => {
    let s: GameState = doorNight('sprawling', 1)
    const heard: { sound: string; kind: string | null; want: string }[] = []
    const seen = new Set<string>()
    for (let tick = 0; tick < 90 * TICK_HZ && s.act === 'breach' && s.breach.opening !== null; tick++) {
      const next = advanceGame(s, { act: 'breach', input: nextOpeningInput(s) })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      s = next.state
      if (s.act !== 'breach' || s.breach.opening === null) break
      const view = breachView(s, next.events)
      const scene = sceneOf(s, { screen: 'firstPerson', view } as never)
      const level = s.level
      const cues = [...view.sounds, ...(view.opening?.moments ?? []).filter((m) => !seen.has(m.key) && seen.add(m.key)).map((m) => m.cue)]
      for (const c of cues) {
        const want = c.sound === 'animal.die' ? level.opening.pair.small : c.sound === 'animal.roar' || c.sound === 'animal.charge' ? level.headline.species : null
        if (want === null || !c.at || c.sound === 'animal.charge' && s.breach.opening.raptor) continue
        heard.push({ sound: c.sound, kind: animalAt(scene, c.at, c.by)?.kind ?? null, want })
      }
    }
    expect(heard.map((h) => h.sound).sort()).toEqual(['animal.charge', 'animal.die', 'animal.roar', 'animal.roar'])
    for (const h of heard) expect(h.kind, h.sound).toBe(h.want)
  })

  it("holds back the chitter of an animal coming, and no other's", () => {
    const scene = { kind: 'quiet', space: 'night', animals: [{ at: { x: 0, z: -3 }, kind: 'velociraptor', hunts: true, key: 'actor:1', coming: 0.4 }, { at: { x: 9, z: -3 }, kind: 'velociraptor', hunts: true, key: 'actor:2' }] } as const
    expect(chitterHeld(scene, { x: 0, z: -3 })).toBe(true)
    expect(chitterHeld(scene, { x: 9, z: -3 })).toBe(false)
  })
})

// Sound nine (gameplay, 09:26Z: "rest && damaged" is the walk home hurt).
describe('a large animal walking home hurt (sound nine)', () => {
  // Sound eleven: whenever it is hurt, in any gait, as the view draws it (Astra's limp and limping run for a damaged walk, run or charge).
  it('limps while it is damaged, resting or charging, and not before it is hurt', () => {
    const s = night()
    const b = s.breach
    const a = b.actors.find((x) => x.pack === null && x.mode !== 'dead') ?? b.actors[0]!
    const heard = (actor: typeof a) => {
      const scene = sceneOf({ ...s, breach: { ...b, actors: b.actors.map((x) => (x.id === a.id ? actor : x)) } }, null)
      return scene.kind === 'night' ? scene.animals.find((x) => x.key === `actor:${a.id}`)?.limping : 'no night'
    }
    expect(heard({ ...a, mode: 'rest', damaged: true })).toBe(true)
    expect(heard({ ...a, mode: 'rest' })).toBeUndefined()
    expect(heard({ ...a, mode: 'charge', damaged: true })).toBe(true)
    expect(heard({ ...a, mode: 'charge' })).toBeUndefined()
  })
})
