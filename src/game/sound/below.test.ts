/**
 * Sound sixteen (R188 (2); 09 sections 2, 3.1 and 12): prototype 1's room by ear, through the game's own engine with no sound
 * made (nullAudio.ts): the wheel's ratchet follows the turning and stops when let go; from below, the room hums while you are
 * in it, an animal walking overhead is heard a step at a time, and one standing over the hatch you are at is heard through
 * the steel, with nothing when none waits.
 */
import { describe, expect, it } from 'vitest'
import { ROOM_SOUND } from '../../core/data/sound.ts'
import { installNullAudio, NullContext } from '../../../tools/sound/nullAudio.ts'
import type { Below } from './below.ts'
import { createEngine } from './engine.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'

installNullAudio()

const ear = { x: 0, y: -4, z: 0, yaw: 0 }
const raptor = (x: number, z: number): HeardAnimal => ({ at: { x, z }, kind: 'velociraptor', hunts: true, key: 'actor:5', voice: 0.3 })
const night = (animals: HeardAnimal[], below?: Below): SoundScene => ({ kind: 'night', player: { x: 0, z: 0 }, surface: 'paving', animals, hunterMetres: 30, visitorCenter: null, ...(below ? { below } : {}) })

function engineAt(): ReturnType<typeof createEngine> {
  const ctx = new NullContext()
  return createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, 3)
}

describe("the hatch's wheel", () => {
  it('ratchets one pawl each ROOM_SOUND.ratchet.everySeconds from a turn sent every tick, tighter as it turns', () => {
    const engine = engineAt()
    const scene = night([])
    engine.update(scene, ear, 0)
    let heard = 0
    for (let tick = 0; tick < 30; tick++) if (engine.cue({ sound: 'hatch.ratchet', at: { x: 1, y: 0, z: -1 }, volume: 1, share: tick / 30 }, scene, ear, tick / 30)) heard++
    expect(heard).toBe(Math.ceil(30 / Math.ceil(ROOM_SOUND.ratchet.everySeconds * 30 - 1e-9)))
  })
})

describe('from below (09: "hooves and claws overhead", "a rumble through the steel")', () => {
  const hatch = { x: 0, z: 0 }

  it('hums while you are in the room, and stops as you leave it', () => {
    const engine = engineAt()
    expect(engine.update(night([], { inRoom: true, hatches: [] }), ear, 0).map((h) => h.key)).toContain('room.hum')
    expect(engine.update(night([], { inRoom: true, hatches: [] }), ear, 1).map((h) => h.key)).not.toContain('room.hum')
    expect(engine.update(night([], { inRoom: false, hatches: [] }), ear, 2).map((h) => h.key)).toContain('room.hum:stop')
  })

  // 593 (playtest day-6, 2026-12-27, 363 to 386: "something ground its teeth close at my right all the time"): whoever is over him is not at his shoulder.
  it('hears the feet of one that hunts over him, and not its breath beside him, which above ground he hears', () => {
    const heard = (below?: Below): Set<string> => {
      const engine = engineAt(), out = new Set<string>()
      for (let i = 0; i < 20 * 30; i++) for (const h of engine.update(night([{ ...raptor(3 + 2 * Math.sin(i / 40), 2 + i * 0.004), stirred: 'found' }], below), ear, i / 30)) out.add(h.key)
      return out
    }
    expect(heard().has('animal.prowl')).toBe(true)
    const under = heard({ inRoom: true, hatches: [] })
    expect(under.has('animal.prowl')).toBe(false)
    expect(under.has('animal.overhead')).toBe(true)
  })

  it('hears an animal walking overhead a step at a time, as that animal, and nothing of one standing still', () => {
    const engine = engineAt()
    const below = { inRoom: true, hatches: [] }
    const steps = (from: number, move: boolean): string[] => {
      const out: string[] = []
      for (let i = 0; i < 60; i++) {
        const t = from + i / 30
        for (const h of engine.update(night([move ? raptor(6 + i * 0.1, 4) : { ...raptor(9, -7), key: 'actor:6' }], below), ear, t)) if (h.key === 'animal.overhead') out.push(h.who ?? '')
      }
      return out
    }
    const walking = steps(0, true)
    expect(walking.length).toBeGreaterThanOrEqual(2)
    expect(new Set(walking)).toEqual(new Set(['actor:5']))
    expect(steps(10, false)).toEqual([])
  })

  it('hears an animal standing over the hatch you are at through the steel, and nothing when none waits', () => {
    const engine = engineAt()
    const below = { inRoom: false, hatches: [hatch] }
    expect(engine.update(night([raptor(30, 0)], below), ear, 0).filter((h) => h.key.startsWith('hatch.rumble'))).toEqual([])
    const there = engine.update(night([raptor(1.5, 1)], below), ear, 1).filter((h) => h.key === 'hatch.rumble')
    expect(there.map((h) => h.who)).toEqual(['actor:5'])
    expect(engine.update(night([raptor(1.5, 1)], below), ear, 2).filter((h) => h.key.startsWith('hatch.rumble'))).toEqual([])
    expect(engine.update(night([raptor(30, 0)], below), ear, 3).map((h) => h.key)).toContain('hatch.rumble:stop')
  })
})
