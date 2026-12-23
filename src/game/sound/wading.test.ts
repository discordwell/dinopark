/** Found by a fresh player (one-4, 334, 2026-12-23): "Feet in the stream sound the same as on stone." Through the game's own engine, no sound made (nullAudio.ts). */
import { describe, expect, it } from 'vitest'
import { installNullAudio, NullContext } from '../../../tools/sound/nullAudio.ts'
import type { BreachAct } from '../../contract/game.ts'
import { heardWords } from '../../core/data/heardWords.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { groundAt } from '../../core/ground/world.ts'
import { oneNight } from '../../core/testing/oneNight.ts'
import { createEngine } from './engine.ts'
import { sceneOf } from './scene.ts'

installNullAudio()

const act = oneNight('compact')
const standing = (at: Vec2): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at, feet: groundAt(act.level, at), inside: null, underground: null } } })
/** What a listener is told of a step taken at `at`. */
const stepAt = (at: Vec2): string => {
  const ctx = new NullContext()
  const engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, 3)
  const scene = sceneOf(standing(at), null)
  const ear = { x: at.x, y: 1.7, z: at.z, yaw: 0 }
  engine.update(scene, ear, 0)
  const heard = engine.cue({ sound: 'step.walk', at: null, volume: 0.4 }, scene, ear, 0)!
  return heardWords(heard.as === undefined ? 'step.walk' : `step.walk:${heard.as}`)!
}
const middle = (kind: 'stream' | 'walk'): Vec2[] => act.level.land!.ways.filter((w) => w.kind === kind).flatMap((w) => w.at.slice(1, -1).map(([x, z]) => ({ x, z })))

describe('your steps', () => {
  it('wade where the water is, and do not on a walk', () => {
    const streams = middle('stream').filter((p) => act.level.land!.crossings.every((c) => Math.hypot(p.x - (c.a.x + c.b.x) / 2, p.z - (c.a.z + c.b.z) / 2) > 12))
    expect(streams.length).toBeGreaterThan(3)
    for (const p of streams) expect(stepAt(p), `${p.x}, ${p.z}`).toBe('your footsteps wading')
    const walks = middle('walk')
    expect(walks.length).toBeGreaterThan(3)
    expect(walks.filter((p) => stepAt(p) === 'your footsteps').length).toBeGreaterThan(walks.length * 0.8)
  })
})
