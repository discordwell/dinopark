/**
 * Sound fifteen, step 2 (R177 (1), R182 (2); the research's rules 4 to 6): the growl rises from where its animal stands
 * for its whole lead and ends with the bite; in biting reach it sounds different; an animal awake to you and near is heard
 * prowling, never evenly; the bed steps down for it. Through the game's own engine with no sound made (nullAudio.ts).
 */
import { describe, expect, it } from 'vitest'
import { EARS, GROWL, PROWL } from '../../core/data/sound.ts'
import { FODDER } from '../../core/data/animals.ts'
import { installNullAudio, NullContext } from '../../../tools/sound/nullAudio.ts'
import { sideOf } from './ears.ts'
import { createEngine } from './engine.ts'
import { createProwl } from './prowl.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'
import { seeded } from './synth.ts'

installNullAudio()

const raptor = (x: number, z: number, more: Partial<HeardAnimal> = {}): HeardAnimal => ({ at: { x, z }, kind: 'velociraptor', hunts: true, key: 'actor:3', voice: 0.4, ...more })
const night = (animals: HeardAnimal[]): SoundScene => ({ kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals, hunterMetres: 10, visitorCenter: null })
const ear = { x: 0, y: 1.7, z: 0, yaw: 0 }

function engineAt(): { engine: ReturnType<typeof createEngine>; ctx: NullContext } {
  const ctx = new NullContext()
  return { engine: createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, 1), ctx }
}

describe('the growl (R177 (1))', () => {
  it('is held from where its animal stands from the growl until its bite, and says behind when it is behind', () => {
    const { engine } = engineAt()
    // Behind you: you look along -z (yaw 0), the raptor 9 m at your back.
    const scene = night([raptor(0, 9, { stirred: 'found' })])
    engine.update(scene, ear, 0)
    expect(engine.cue({ sound: 'animal.growl', at: { x: 0, y: 0, z: 9 }, volume: 1, lead: 2 }, scene, ear, 0)).not.toBeNull()
    const held = engine.update(scene, ear, 0.04).find((h) => h.key === 'animal.growl:held')
    expect(held?.who).toBe('actor:3')
    expect(sideOf(held!.pan, held!.ahead!)).toBe('behind')
    // It holds through its lead: nothing stops it at 1.9 s.
    expect(engine.update(scene, ear, 1.9).some((h) => h.key === 'animal.coming:stop')).toBe(false)
    // The bite spends it.
    engine.cue({ sound: 'player.hurt', at: null, volume: 1 }, scene, ear, 2)
    expect(engine.update(scene, ear, 2.04).some((h) => h.key === 'animal.coming:stop')).toBe(true)
  })

  it('sounds different in biting reach: close-miked once within FODDER.stalkMetres', () => {
    expect(GROWL.reachMetres).toBe(FODDER.stalkMetres)
    const { engine } = engineAt()
    const far = night([raptor(0, -14, { stirred: 'found' })])
    engine.update(far, ear, 0)
    engine.cue({ sound: 'animal.growl', at: { x: 0, y: 0, z: -14 }, volume: 1, lead: 2 }, far, ear, 0)
    expect(engine.update(far, ear, 0.04).some((h) => h.key === 'animal.growl:close')).toBe(false)
    const close = night([raptor(0, -6, { stirred: 'found' })])
    expect(engine.update(close, ear, 0.5).some((h) => h.key === 'animal.growl:close')).toBe(true)
  })

  it('goes with its animal: a growl whose animal has left the night is not held on', () => {
    const { engine } = engineAt()
    const scene = night([raptor(0, -10, { stirred: 'found' })])
    engine.update(scene, ear, 0)
    engine.cue({ sound: 'animal.growl', at: { x: 0, y: 0, z: -10 }, volume: 1, lead: 2 }, scene, ear, 0)
    engine.update(scene, ear, 0.04)
    expect(engine.update(night([]), ear, 0.5).some((h) => h.key === 'animal.coming:stop')).toBe(true)
  })
})

describe('prowling (R177 (1): "you can hear directionally where they\'re prowling around")', () => {
  const player = { x: 0, z: 0 }
  it('hears an animal awake to you and near once it has been quiet, then unevenly, so it is no pulse', () => {
    const p = createProwl(seeded(4))
    p.heard('actor:3', 0)
    const ts = p.update([raptor(0, -10, { stirred: 'found' })], player, new Set(), 0, 30).map((x) => x.t)
    expect(ts[0]).toBeCloseTo(PROWL.quietSeconds)
    const gaps = ts.slice(1).map((t, i) => t - ts[i]!)
    expect(gaps.length).toBeGreaterThan(8)
    for (const g of gaps) expect(g).toBeGreaterThanOrEqual(PROWL.everySeconds[0])
    for (const g of gaps) expect(g).toBeLessThanOrEqual(PROWL.everySeconds[1])
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(0.4)
  })

  it('is not heard from one asleep, one far, one growling, or one following at its distance', () => {
    const p = createProwl(seeded(4))
    const none = (a: HeardAnimal, growling = new Set<string>()) => p.update([a], player, growling, 0, 10)
    expect(none(raptor(0, -10))).toEqual([])
    expect(none(raptor(0, -(EARS.nearMetres + 1), { stirred: 'found' }))).toEqual([])
    expect(none(raptor(0, -10, { stirred: 'found' }), new Set(['actor:3']))).toEqual([])
    expect(none(raptor(0, -10, { stirred: 'found', following: true }))).toEqual([])
  })

  it('is heard in the engine from where the animal is, with whose it is', () => {
    const { engine } = engineAt()
    const scene = night([raptor(-8, 0, { stirred: 'roused' })])
    const all = [0, 0.5, 1, 1.5, 2, 2.5, 3].flatMap((t) => engine.update(scene, ear, t))
    const prowled = all.find((h) => h.key === 'animal.prowl')
    expect(prowled?.who).toBe('actor:3')
    expect(sideOf(prowled!.pan, prowled!.ahead!)).toBe('left')
  })
})

describe('every animal sound has an animal behind it (R182 (2))', () => {
  // Found playing (sound fifteen, tools/sound/ears.ts): the pack's answer to a hiss came from a made-up place 3 m off.
  it("answers a pack's hiss only from another of its pack, where that one stands, listed with whose it is", () => {
    const { engine } = engineAt()
    const hisser = raptor(0, -10, { stirred: 'found' })
    const mate = raptor(-9, 0, { stirred: 'found', key: 'actor:4' })
    const scene = night([hisser, mate])
    const answers = Array.from({ length: 40 }, (_, i) => {
      const t = i * 20
      engine.update(scene, ear, t)
      engine.cue({ sound: 'animal.hiss', at: { x: 0, y: 0, z: -10 }, volume: 1 }, scene, ear, t)
      return engine.update(scene, ear, t + 0.04).filter((h) => h.key === 'pack.answer')
    }).flat()
    expect(answers.length).toBeGreaterThan(0)
    for (const a of answers) {
      expect(a.who).toBe('actor:4')
      expect(sideOf(a.pan, a.ahead!)).toBe('left')
    }
    const { engine: alone } = engineAt()
    const lone = night([hisser])
    const none = Array.from({ length: 40 }, (_, i) => {
      alone.update(lone, ear, i * 20)
      alone.cue({ sound: 'animal.hiss', at: { x: 0, y: 0, z: -10 }, volume: 1 }, lone, ear, i * 20)
      return alone.update(lone, ear, i * 20 + 0.04).filter((h) => h.key === 'pack.answer')
    }).flat()
    expect(none).toEqual([])
  })
})
