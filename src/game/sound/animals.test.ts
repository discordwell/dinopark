/**
 * Sound eight, step 5 (R150, the owner's passage on what the animals want, read as motive): what the night's animal sounds
 * say. An animal that would sooner not fight tells you off up close and does not roar a charge; one a round hits and does
 * not drop cries where it stands, so a wounding hit is not heard as a miss; an animal with no pack is one voice.
 */
import { describe, expect, it } from 'vitest'
import type { GameEvent } from '../../contract/game.ts'
import { startBreach } from '../../core/breach/start.ts'
import { WINDUP } from '../../core/data/sound.ts'
import { actorId, seedOf } from '../../core/ids.ts'
import { soundsFor, type BreachHearing } from '../../core/view/sounds.ts'
import { corridorLevel, corridorWithAnimal } from '../../testing/levels.ts'
import { playOpening } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { sceneOf } from './scene.ts'

const hearing: BreachHearing = { actorAt: (id) => (id === actorId(3) ? { x: 5, z: -2 } : null), packAt: () => null, armed: true }
const names = (events: readonly GameEvent[]) => soundsFor(events, hearing).map((c) => c.sound)

describe('sound eight, R150: the animals by ear', () => {
  it('a round that hits and does not drop the animal is heard as its cry where it stands; a kill and a miss are not', () => {
    const shot = { kind: 'shot', from: { x: 0, z: 0 }, to: { x: 5, z: -2 }, hit: actorId(3) } as GameEvent
    const hurt = soundsFor([shot], hearing).find((c) => c.sound === 'animal.hurt')
    expect(hurt?.at).toEqual({ x: 5, y: 0, z: -2 })
    expect(names([shot, { kind: 'actorDown', actor: actorId(3), by: 'you' } as GameEvent])).not.toContain('animal.hurt')
    expect(names([{ ...shot, hit: null } as GameEvent])).toEqual(['rifle.shot'])
  })

  // Sound eleven (gameplay's flinch; stranger S: "The triceratops showed nothing when I shot it").
  it('a round in a large animal is heard once, as its flinch where it stands; a round in the big one flinches where the round ended', () => {
    const shot = { kind: 'shot', from: { x: 0, z: 0 }, to: { x: 5, z: -2 }, hit: actorId(3) } as GameEvent
    const flinch = { kind: 'flinch', actor: actorId(3), at: { x: 5, z: -2 }, from: { x: 0, z: 0 } } as GameEvent
    const cues = soundsFor([shot, flinch], hearing)
    expect(cues.map((c) => c.sound)).toEqual(['rifle.shot', 'animal.flinch'])
    expect(cues[1]!.at).toEqual({ x: 5, y: 0, z: -2 })
    const big = soundsFor([{ kind: 'shot', from: { x: 0, z: 0 }, to: { x: 9, z: 4 }, hit: null, bigOne: true } as GameEvent], hearing)
    expect(big.map((c) => [c.sound, c.at])).toEqual([['rifle.shot', null], ['animal.flinch', { x: 9, y: 0, z: 4 }]])
  })

  // Found by sound fifteen's instrument (ears.ts --strays): a round's end landed 5.9 m from the big one's middle, outside the
  // voice's reach, and its cry came from no animal.
  it('a round in the big one cries from the big one where it stands, not from where the round ended', () => {
    const shot = { kind: 'shot', from: { x: 0, z: 0 }, to: { x: 9, z: 4 }, hit: null, bigOne: true } as GameEvent
    const cues = soundsFor([shot], { ...hearing, headlineAt: { x: 14, z: 6 } })
    expect(cues.find((c) => c.sound === 'animal.flinch')?.at).toEqual({ x: 14, y: 0, z: 6 })
  })

  it('a large animal winding up snorts and stamps as its tell does; it does not roar', () => {
    for (const attack of ['charge', 'swing', 'stamp'] as const) {
      const cues = soundsFor([{ kind: 'windup', actor: actorId(3), at: { x: 9, z: 0 }, attack } as GameEvent], hearing)
      expect(cues.map((c) => c.sound)).toEqual(['animal.near'])
      expect(cues[0]?.volume).toBe(WINDUP[attack])
    }
  })

  // Sound nine (gameplay's backedOff, 09:26Z): the end of the warning is heard, and not as the warning.
  it('a large animal that finds you out of reach settles where it stands, not with its snort', () => {
    const cues = soundsFor([{ kind: 'backedOff', actor: actorId(3), at: { x: 9, z: 0 } } as GameEvent], hearing)
    expect(cues.map((c) => c.sound)).toEqual(['animal.settle'])
    expect(cues[0]?.at).toEqual({ x: 9, y: 0, z: 0 })
  })

  it("small ones scattering from your noise are heard as their own feet, not a man's sprint (night-local-7)", () => {
    const cues = soundsFor([{ kind: 'scatter', actor: actorId(3), at: { x: -4, z: 1 }, from: { x: 0, z: 0 }, noise: 'sprint' } as GameEvent], hearing)
    expect(cues.map((c) => c.sound)).toEqual(['animal.step'])
    expect(cues[0]?.at).toEqual({ x: -4, y: 0, z: 1 })
  })

  it('an animal with no pack is heard alone, a pack animal with its pack', () => {
    const level = { ...corridorWithAnimal('triceratops', 'loose'), packs: corridorLevel().packs }
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const game = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
    const scene = sceneOf(game, null)
    if (scene.kind !== 'night') throw new Error(`a night, not ${scene.kind}`)
    const actors = game.breach.actors.filter((a) => a.mode !== 'dead')
    expect(actors.some((a) => a.pack === null)).toBe(true)
    expect(actors.some((a) => a.pack !== null)).toBe(true)
    for (const a of actors) expect(scene.animals.find((h) => h.key === `actor:${a.id}`)?.alone, `${a.kind} ${a.id}`).toBe(a.pack === null ? true : undefined)
    expect(scene.animals.filter((h) => h.key === 'headline').every((h) => h.alone)).toBe(true)
  })
})
