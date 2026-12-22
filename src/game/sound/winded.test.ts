/**
 * R224 (2026-12-22, the coordinating session's; night-step-53, bitten with the run key held: "I was out of breath and
 * nothing had told me"). The breath of a run died away as the run gave out, and the list a step-mode player reads had no
 * word of it. Through the game's own engine with no sound made (nullAudio.ts), from the rules' own player.
 */
import { describe, expect, it } from 'vitest'
import { installNullAudio, NullContext } from '../../../tools/sound/nullAudio.ts'
import type { PlayerState } from '../../contract/breach.ts'
import { stride } from '../../core/breach/player.ts'
import { breathingOf } from '../../core/breach/breath.ts'
import { BREATH_LEFT, PLAYER } from '../../core/data/breach.ts'
import { heardWords } from '../../core/data/heardWords.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { tickOf } from '../../core/ids.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { createEngine } from './engine.ts'
import type { SoundScene } from './scene.ts'

installNullAudio()

const ear = { x: 0, y: 1.7, z: 0, yaw: 0 }
const fresh: PlayerState = { at: { x: 0, z: 0 }, yaw: 0, pitch: 0, stance: 'walk', sprintLeft: PLAYER.sprintSeconds, underground: null, inside: null, walkedMetres: 0, cooldown: 0 }

/** What is heard of your breath with the run key held for `seconds`, each with the breath left when it began, and whether you ran. */
function run(seconds: number): { key: string; t: number; left: number; stance: string; placed: boolean | undefined }[] {
  const ctx = new NullContext()
  const engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, 1)
  let player = fresh
  const heard: { key: string; t: number; left: number; stance: string; placed: boolean | undefined }[] = []
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const { stance, sprintLeft, winded } = stride(player, { ...IDLE_INPUT, moveZ: 1, sprint: true }, 1 / TICK_HZ)
    const { winded: _was, ...body } = player
    player = { ...body, stance, sprintLeft, ...(winded ? { winded } : {}) }
    const breathing = breathingOf({ tick: tickOf(i), player })
    const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [], hunterMetres: Infinity, visitorCenter: null, ...(breathing ? { breathing } : {}) }
    ctx.currentTime = i / TICK_HZ
    for (const h of engine.update(scene, ear, i / TICK_HZ)) if (h.key.startsWith('breath.')) heard.push({ key: h.key, t: i / TICK_HZ, left: sprintLeft, stance, placed: h.placed })
  }
  return heard
}

describe('the breath of a run (R224)', () => {
  it('is heard running short before the run gives out, and spent for as long as you cannot run', () => {
    const heard = run(PLAYER.sprintSeconds + PLAYER.secondWindSeconds + 1)
    expect(heard.map((h) => h.key).slice(0, 3)).toEqual(['breath.short', 'breath.spent', 'breath.spent:stop'])
    const [short, spent, back] = heard as [typeof heard[0], typeof heard[0], typeof heard[0]]
    // A second or more of running is left when it says so.
    expect(short.stance).toBe('sprint')
    expect(short.left).toBeGreaterThan(1)
    expect(short.left).toBeCloseTo(BREATH_LEFT.short, 1)
    expect(spent.left).toBeLessThan(0.05)
    expect(back.t - spent.t).toBeCloseTo(PLAYER.secondWindSeconds, 0)
    // It stops as the breath to run on is back (player.test.ts: you run from the next tick).
    expect(back.left).toBeGreaterThanOrEqual(PLAYER.secondWindSeconds - 1e-6)
    // It is at you, and said in words that name no key and no rule.
    for (const h of [short, spent]) {
      expect(h.placed).toBe(false)
      expect(heardWords(h.key)).toMatch(/your own breath/)
    }
  })
})
