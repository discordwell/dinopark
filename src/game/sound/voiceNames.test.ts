/**
 * Sound sixteen (Addendum 32 (3)): his step tool's checker replayed a night and got the same state but `animal.hiss:yip`
 * against `animal.hiss:clack` at the same time, loudness and place, because the page seeds its engine's dice afresh. Two
 * pages that hear the same night name the same voices.
 */
import { describe, expect, it } from 'vitest'
import { installNullAudio, NullContext } from '../../../tools/sound/nullAudio.ts'
import { createEngine } from './engine.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'

installNullAudio()

const raptor = (key: string, x: number, z: number): HeardAnimal => ({ at: { x, z }, kind: 'velociraptor', hunts: true, key, voice: 0.4, stirred: 'found' })
const ear = { x: 0, y: 1.7, z: 0, yaw: 0 }

/** A page's log of a pack hissing once a second for a minute, its engine seeded as sound.ts seeds it: by chance. */
function heardBy(pageSeed: number): string[] {
  const ctx = new NullContext()
  const engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, pageSeed)
  const log: string[] = []
  for (let s = 0; s < 60; s++) {
    const tick = 30 * s
    const animals = [raptor('actor:1', -6 + (s % 5), -12), raptor('actor:2', 7, -15 + (s % 3))]
    const scene: SoundScene = { kind: 'night', tick, player: { x: 0, z: 0 }, surface: 'grass', animals, hunterMetres: 12, visitorCenter: null }
    ctx.currentTime = s
    const by = animals[s % 2]!
    const heard = engine.cue({ sound: 'animal.hiss', at: { x: by.at.x, y: 0, z: by.at.z }, volume: 1 }, scene, ear, s)
    if (heard) log.push(`${s}s animal.hiss${heard.as ? `:${heard.as}` : ''}`)
    for (const h of engine.update(scene, ear, s + 0.5)) if (h.key === 'pack.answer') log.push(`${s}s pack.answer ${h.who}`)
  }
  return log
}

describe("a voice's name in the heard log (Addendum 32 (3))", () => {
  it('is the same on two pages that hear the same night, and still varies through it', () => {
    const one = heardBy(12345)
    const two = heardBy(987654321)
    expect(two).toEqual(one)
    const names = new Set(one.filter((l) => l.includes('animal.hiss')).map((l) => l.split(' ')[1]))
    expect(names.size).toBeGreaterThan(1)
  })
})
