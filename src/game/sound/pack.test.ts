/**
 * Sound twelve, the second fight heard (lane/pack's events on main since da426c94; docs/design/round-6/pack.md): a pair
 * hunter your round hurt cries on its drawn buckle, its pair is heard running where it turned, settling at its distance,
 * and rising on easy prey, each where it is; a follower is heard as one while its pair keeps its distance, and only then.
 */
import { describe, expect, it } from 'vitest'
import type { GameEvent } from '../../contract/game.ts'
import { startBreach } from '../../core/breach/start.ts'
import { PACK_FOLLOW, PACK_HEARD, PACK_RISE } from '../../core/data/sound.ts'
import { actorId, packId, seedOf } from '../../core/ids.ts'
import { soundsFor, type BreachHearing } from '../../core/view/sounds.ts'
import { corridorLevel, corridorWithAnimal } from '../../testing/levels.ts'
import { playOpening } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { createFollow } from './follow.ts'
import { sceneOf, type HeardAnimal } from './scene.ts'

const hearing: BreachHearing = { actorAt: (id) => (id === actorId(3) ? { x: 5, z: -2 } : null), packAt: () => null, armed: true }
const at = { x: 12, z: -18 }
const placed = { x: 12, y: 0, z: -18 }

describe('sound twelve: the second fight by ear', () => {
  it('each of the four is heard where it happened, in its own voice', () => {
    const pack = packId(2)
    const heard = (e: GameEvent) => soundsFor([e], hearing).map((c) => ({ sound: c.sound, at: c.at, after: c.after }))
    expect(heard({ kind: 'packWounded', actor: actorId(3), at } as GameEvent)).toEqual([{ sound: 'animal.hurt', at: placed, after: PACK_HEARD.woundCryAfter }])
    expect(heard({ kind: 'packRuns', pack, at, why: 'killed' } as GameEvent)).toEqual([{ sound: 'pack.flee', at: placed, after: undefined }])
    expect(heard({ kind: 'packFollows', pack, at } as GameEvent)).toEqual([{ sound: 'pack.follow', at: placed, after: undefined }])
    expect(heard({ kind: 'packRises', pack, at, why: 'empty' } as GameEvent)).toEqual([{ sound: 'pack.rise', at: placed, after: undefined }])
  })

  it('a round that wounds a pair hunter is heard once, on its buckle, not also on the round', () => {
    const shot = { kind: 'shot', from: { x: 0, z: 0 }, to: { x: 5, z: -2 }, hit: actorId(3) } as GameEvent
    const wounded = { kind: 'packWounded', actor: actorId(3), at: { x: 5, z: -2 } } as GameEvent
    const cues = soundsFor([shot, wounded], hearing)
    expect(cues.map((c) => c.sound)).toEqual(['rifle.shot', 'animal.hurt'])
    expect(cues[1]?.after).toBe(PACK_HEARD.woundCryAfter)
  })

  // lane/pack 15:12Z, played through the hand: "the rifle emptied with two followers in view brought animal.hiss twice at once (the rise)".
  it("the followers' warning answers their rise, after its clicks, not on top of them", () => {
    const rise = { kind: 'packRises', pack: packId(2), at, why: 'empty' } as GameEvent
    const warn = { kind: 'attention', actor: actorId(3), at, state: 'warning', by: 'sight' } as GameEvent
    const cues = soundsFor([rise, warn], hearing)
    expect(cues.map((c) => [c.sound, c.after])).toEqual([['pack.rise', undefined], ['animal.hiss', PACK_RISE.seconds]])
    // Without a rise, a warning by sight is heard at once, as ever.
    expect(soundsFor([warn], hearing).map((c) => c.after)).toEqual([undefined])
  })

  it('an animal is heard following exactly while its pair keeps its distance', () => {
    const level = { ...corridorWithAnimal('triceratops', 'loose'), packs: corridorLevel().packs }
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const game = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
    const hunter = game.breach.actors.find((a) => a.pack !== null && a.mode !== 'dead')
    if (!hunter) throw new Error('no pack hunter in the corridor')
    for (const phase of ['run', 'keep', 'rise', 'in'] as const) {
      const actors = game.breach.actors.map((a) => (a.id === hunter.id ? { ...a, turned: { phase, since: game.breach.tick } } : a))
      const scene = sceneOf({ ...game, breach: { ...game.breach, actors } }, null)
      if (scene.kind !== 'night') throw new Error(`a night, not ${scene.kind}`)
      expect(scene.animals.filter((h) => h.following).map((h) => h.key), phase).toEqual(phase === 'keep' ? [`actor:${hunter.id}`] : [])
    }
  })

  // Sound eleven's finding: "Behind and in front sound alike to an ear."
  it('a follower behind you, while you stand still, shifts its feet after it chuckles; one in front, or with you walking, does not', () => {
    const heard = (behind: boolean, walking: boolean) => {
      const follow = createFollow()
      const a: HeardAnimal = { at: { x: 0, z: 16 }, kind: 'velociraptor', hunts: true, key: 'actor:1', following: true }
      const out = []
      for (let t = 0; t < 12; t += 1 / 60) out.push(...follow.update([a], t, t + 0.35, { x: 0, z: walking ? -1.5 * t : 0 }, () => behind))
      return out
    }
    const still = heard(true, false)
    expect(still.length).toBeGreaterThanOrEqual(2)
    for (const c of still) expect(c.feet).toBeCloseTo(c.t + PACK_FOLLOW.feet.afterSeconds, 6)
    expect(heard(false, false).every((c) => c.feet === undefined)).toBe(true)
    expect(heard(true, true).every((c) => c.feet === undefined)).toBe(true)
  })
})
