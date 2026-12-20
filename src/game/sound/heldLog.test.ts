/**
 * Regression (check-step-r1 (d), 2026-12-20: an agent playtester's heard list had `animal.feed loud 0.122 left`,
 * `relay.hold loud 1.000 ahead or behind`, `animal.tell loud 2.000 right` and a bare `animal.feed:stop`): the night's held
 * sounds were logged for a driver (window.__heard, tools/proof/hand.ts) by stereo side alone, and their ends with no place
 * at all, though the engine knew where each was. Every held sound of the night, starting or stopping, now says how far
 * ahead and how far off it is heard, or that it is at you.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { forward, right } from '../../core/geom/vec2.ts'
import { doorNight } from '../../../tools/night-lead.ts'
import { padOf } from '../fp/flight.ts'
import { sceneOf, type HeardAnimal, type SoundScene } from './scene.ts'

/** What the page logs of a sound for a driver (sound.ts HeardLog). */
type Logged = { key: string; pan: number; gain: number; ahead?: number; metres?: number; placed?: boolean }

/**
 * Web Audio for Node, silent: a running context whose every node, param and buffer takes every call and reads as 0, so
 * the page's sound runs for its log alone.
 */
function silentAudio(): void {
  const anything: unknown = new Proxy(function () {}, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'then' ? undefined : key === 'state' ? 'running' : key === 'currentTime' ? 0 : anything),
    set: () => true,
    apply: () => anything,
    construct: () => anything as object,
  })
  for (const name of ['StereoPannerNode', 'GainNode', 'BiquadFilterNode', 'OscillatorNode', 'AudioBufferSourceNode', 'ConstantSourceNode', 'ConvolverNode', 'DelayNode', 'DynamicsCompressorNode', 'WaveShaperNode', 'ChannelMergerNode'])
    vi.stubGlobal(name, function () {
      return anything
    })
  vi.stubGlobal('OfflineAudioContext', class {})
  vi.stubGlobal('AudioContext', function () {
    return anything
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe("the night's held sounds, logged for a driver", () => {
  it('each, starting or stopping, says where it is heard from, or that it is at you', async () => {
    const logged: Logged[] = []
    const gestures = new Map<string, () => void>()
    vi.stubGlobal('window', { __heard: logged, addEventListener: (type: string, f: () => void) => gestures.set(type, f), removeEventListener: () => {} })
    vi.stubGlobal('navigator', { userActivation: { isActive: true } })
    silentAudio()
    const { createSoundPlayer } = await import('./sound.ts')
    // The player's first click starts the page's sound.
    gestures.get('pointerdown')?.()
    const player = createSoundPlayer()
    const door = doorNight('exposed', 1)
    const game: BreachAct = { ...door, breach: { ...door.breach, opening: null } }
    const night = sceneOf(game, null)
    if (night.kind !== 'night') throw new Error(`the night's scene is ${night.kind}`)
    const { at, yaw } = game.breach.player
    const ear = { x: at.x, y: 1.6, z: at.z, yaw }
    // Everything 14 m ahead of where the player faces and 6 m to the right.
    const [ahead, side] = [forward(yaw), right(yaw)]
    const there = { x: at.x + 14 * ahead.x + 6 * side.x, z: at.z + 14 * ahead.z + 6 * side.z }
    const animal = (key: string, more: Partial<HeardAnimal>): HeardAnimal => ({ at: there, kind: 'velociraptor', hunts: true, key, ...more })
    const play = (scene: SoundScene, frames: number): void => {
      for (let i = 0; i < frames; i++) player.play([], ear, scene)
    }
    // Every held sound of the night started: an animal eating, a relay held, an animal coming, one stunned (and rising),
    // one crouched to leap (its tell), your breath while hurt, and the way out flying in; then all of them stopped.
    play(
      {
        ...night,
        feeding: [{ key: 'pack:1', at: there, kind: 'velociraptor' }],
        hold: { at: there, share: 0.5 },
        jobs: 0,
        hurt: 2,
        animals: [animal('actor:901', { coming: 0.5 }), animal('actor:902', { stunned: 0.5, kind: 'stegosaurus', hunts: false }), animal('actor:903', { crouching: true, voice: 7 })],
        wayOut: padOf({ x: at.x - 40, y: 0, z: at.z + 30 }, 0),
      },
      30,
    )
    play({ ...night, feeding: [], animals: [], hold: undefined, jobs: 1, hurt: undefined, wayOut: undefined }, 30)

    player.dispose()
    const one = (key: string): Logged => {
      const found = logged.filter((h) => h.key === key)
      expect(found, key).toHaveLength(1)
      return found[0]!
    }
    // Heard where it is: ahead and to the right, 15.2 m off; and its end where it was.
    const where = (h: Logged) => ({ placed: h.placed, ahead: h.ahead?.toFixed(3), pan: h.pan.toFixed(3), metres: h.metres?.toFixed(1) })
    const there14by6 = { placed: true, ahead: (14 / Math.hypot(14, 6)).toFixed(3), pan: (6 / Math.hypot(14, 6)).toFixed(3), metres: Math.hypot(14, 6).toFixed(1) }
    for (const key of ['animal.feed', 'animal.feed:stop', 'relay.hold', 'relay.hold:home', 'animal.coming', 'animal.coming:stop', 'animal.stun', 'animal.rise', 'animal.stun:stop', 'animal.tell'])
      expect(where(one(key)), key).toEqual(there14by6)
    // The helicopter is heard where it flies, ending where it last was.
    for (const key of ['way.out', 'way.out:stop']) expect(one(key).placed, key).toBe(true)
    expect(one('way.out:stop').metres).toBeGreaterThan(0)
    // Your breath is at you.
    for (const key of ['player.hurt:breath', 'player.hurt:stop']) expect(one(key).placed, key).toBe(false)
  })
})
