/**
 * Sound eight: the hiss and the chitter held to what they say (rests.ts). Found counting whole nights on the test parks
 * (tools/sound/night-count.ts): a warned pack's hiss, repeated by the view every 1.2 s while it shadows you, was heard
 * 21 to 315 times a night, one animal up to 146 times; and the opening's raptor chittered every 1.1 s from start to
 * finish whatever its distance (stranger N, night-local-6: "pack.chitter, about once a second").
 */
import { describe, expect, it } from 'vitest'
import { CHITTER_CLOSE, HISS_REST } from '../../core/data/sound.ts'
import { closenessOf, createChitterRest, createHissRest } from './rests.ts'
import type { SoundScene } from './scene.ts'

const scene: SoundScene = { kind: 'quiet', space: 'night', animals: [{ at: { x: 0, z: -8 }, kind: 'velociraptor', hunts: true, key: 'actor:1' }, { at: { x: 6, z: -8 }, kind: 'velociraptor', hunts: true, key: 'actor:2' }] }

describe('one animal hisses once in a stretch (sound eight)', () => {
  it('heard once in HISS_REST.seconds however often the view repeats it, and another animal at once', () => {
    const rest = createHissRest()
    const heard = Array.from({ length: Math.round(HISS_REST.seconds / 1.2) * 2 }, (_, k) => rest.admits(scene, { x: 0, z: -8 }, k * 1.2)).filter(Boolean)
    expect(heard).toHaveLength(2)
    expect(rest.admits(scene, { x: 6, z: -8 }, 3)).toBe(true)
  })
})

describe('the chitter by how near (sound eight)', () => {
  const on = (metres: number, seconds: number) => {
    const rest = createChitterRest()
    return Array.from({ length: Math.round(seconds / 1.1) }, (_, k) => rest.admits('actor:1', metres, k * 1.1)).filter(Boolean).length
  }
  it('far, one in three of the view\'s 1.1 s chitters; near, every one: the rate rises as it comes', () => {
    expect(closenessOf(CHITTER_CLOSE.farMetres + 5)).toBe(0)
    expect(closenessOf(CHITTER_CLOSE.nearMetres)).toBe(1)
    expect(on(CHITTER_CLOSE.farMetres, 33)).toBeLessThanOrEqual(10)
    expect(on(CHITTER_CLOSE.nearMetres, 33)).toBe(30)
    expect(on(10, 33)).toBeGreaterThan(on(20, 33))
  })

  // Sound nine, stranger S (breach-s, compact 307 to 315): "Pack chitter "ahead" 30 times in 4 s with no animal anywhere".
  it('hears one animal chitter at most once in CHITTER_CLOSE.leastRestSeconds, however near and however often it is started', () => {
    const rest = createChitterRest()
    const heard = Array.from({ length: 4 * 30 }, (_, k) => rest.admits('actor:1', CHITTER_CLOSE.nearMetres, k / 30)).filter(Boolean).length
    expect(heard).toBeLessThanOrEqual(Math.ceil(4 / CHITTER_CLOSE.leastRestSeconds))
  })
})
