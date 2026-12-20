/**
 * Regression (Addendum 33 item 4, the three step-mode nights: "every member.* sound of a save arrived at one timestamp,
 * and nobody heard or saw the man come"): a man's scene is heard on its clock (saveCues gives each cue its `after`), and
 * the audio was scheduled so, but the log a driver reads (window.__heard, tools/proof/hand.ts) stamped every cue when it
 * was started, so the shot, the boots, the turn and both deaths read as one instant. Each is now logged when it is heard.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import { actorId, memberId } from '../../core/ids.ts'
import { saveCues } from '../../core/view/sounds.ts'
import { doorNight } from '../../../tools/night-lead.ts'
import { sceneOf } from './scene.ts'

type Logged = { t: number; key: string }

/** Web Audio for Node, silent (as heldLog.test.ts): the page's sound runs for its log alone. */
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

describe("a man's scene, as a driver hears it", () => {
  it('logs each of its sounds when it is heard, in the scene\'s order, not all at the moment it began', async () => {
    const logged: Logged[] = []
    const gestures = new Map<string, () => void>()
    let ms = 1000
    vi.stubGlobal('performance', { now: () => ms })
    vi.stubGlobal('window', { __heard: logged, addEventListener: (type: string, f: () => void) => gestures.set(type, f), removeEventListener: () => {} })
    vi.stubGlobal('navigator', { userActivation: { isActive: true } })
    silentAudio()
    const { createSoundPlayer } = await import('./sound.ts')
    gestures.get('pointerdown')?.()
    const player = createSoundPlayer()
    const door = doorNight('exposed', 1)
    const game: BreachAct = { ...door, breach: { ...door.breach, opening: null } }
    const night = sceneOf(game, null)
    if (night.kind !== 'night') throw new Error(`the night's scene is ${night.kind}`)
    const { at, yaw } = game.breach.player
    const ear = { x: at.x, y: 1.6, z: at.z, yaw }
    const near = (dx: number, dz: number) => ({ x: at.x + dx, z: at.z + dz })
    const save: Extract<GameEvent, { kind: 'guardSaves' }> = {
      kind: 'guardSaves',
      member: memberId(0),
      by: actorId(0),
      at: near(0, -3.5),
      from: 'right',
      shotFrom: near(8, 0),
      clear: { left: 20, right: 20, ahead: 20, behind: 20 },
      downInSeconds: 3,
      sceneSeconds: 4,
    }
    const cues = saveCues(save, near(1.5, -1), { at, yaw })
    const last = Math.max(...cues.map((c) => c.after ?? 0))
    expect(last).toBeGreaterThan(1)
    // The scene begins: one frame starts every cue.
    player.play(cues, ear, night)
    const began = ms
    // Then the frames go on, a sixtieth of a second each, until the last is due.
    for (let frame = 0; frame < (last + 0.5) * 60; frame++) {
      ms += 1000 / 60
      player.play([], ear, night)
    }
    player.dispose()
    const ours = logged.filter((h) => h.key.startsWith('member.') || h.key.startsWith('animal.'))
    expect(ours.map((h) => h.key)).toEqual(expect.arrayContaining(['member.rifle', 'member.boot', 'member.hit', 'member.die']))
    // Logged in the order heard, over the scene's seconds, each no earlier than its own beat.
    const times = ours.map((h) => h.t)
    expect(times).toEqual([...times].sort((a, b) => a - b))
    expect(Math.max(...times) - Math.min(...times)).toBeGreaterThan(1000)
    const die = ours.find((h) => h.key === 'member.die')!
    const rifle = ours.find((h) => h.key === 'member.rifle')!
    expect(die.t - rifle.t).toBeGreaterThan(1000)
    expect(rifle.t).toBeGreaterThanOrEqual(began)
  })
})
