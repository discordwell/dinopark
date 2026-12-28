/**
 * 2026-12-24 (playtest far-2: three rounds into the middle of a dilophosaurus, "no effect, no hit, no sign why"): the body a round meets
 * (src/core/breach/nightBody.ts) is the body the picture shows. The worst places of the table tools/actors/true-shot.ts prints, as main had them: up to
 * 95 of 100 parts of a drawn animal that no round met, and up to twenty-nine times its size of empty air round it that every round "hit". A hand's width is let go,
 * and with it a foot in its swing, which is met anywhere in it.
 */
import { describe, expect, it } from 'vitest'
import type { Actor } from '../../contract/breach.ts'
import { SPECIES } from '../../core/data/species.ts'
import { groundAt } from '../../core/ground/world.ts'
import { drawnNight } from '../../../tools/actors/drawnBody.ts'
import { openStage, place, told } from '../../../tools/actors/trueShot.ts'

const stage = openStage()
/** Kind, pose, from how far round it (degrees), metres. */
const WORST = [
  ['dilophosaurus', 'looks', 0, 2], ['dilophosaurus', 'tracks', 0, 5], ['dilophosaurus', 'sleeps', 180, 10], ['dilophosaurus', 'eats', 45, 5], ['dilophosaurus', 'coils', 180, 2],
  ['velociraptor', 'walks', 0, 5], ['velociraptor', 'sniffs', 0, 5], ['velociraptor', 'sleeps', 90, 5], ['velociraptor', 'sleeps', 0, 3], ['dilophosaurus', 'sleeps', 90, 5], ['velociraptor', 'comes', 0, 5], ['velociraptor', 'growls', 90, 5], ['velociraptor', 'screams', 0, 3], ['dilophosaurus', 'screams', 45, 5],
] as const

describe('the picture and the rules have one body', () => {
  it.each(WORST)('a %s that %s, seen from %i degrees round at %i m', (kind, pose, from, metres) => {
    const night = drawnNight(stage.act)
    const { act, body } = place(night, stage, { seconds: 0 }, kind, pose, from, metres, 0)
    const t = told(night, act, body, 0.05)!
    night.dispose()
    expect(t.missed, `drawn and not hit:\n${t.picture()}`).toBeLessThan(0.12)
    expect(t.air, `hit and not drawn:\n${t.picture()}`).toBeLessThan(0.5)
  })
})

// The owner, 2026-12-27: "Fix clipping." Whatever ate or sniffed had its face up to 42 cm in level ground.
it.each([['velociraptor', 'eats'], ['velociraptor', 'sniffs'], ['dilophosaurus', 'eats'], ['dilophosaurus', 'sniffs'], ['velociraptor', 'walks'], ['dilophosaurus', 'looks'], ['velociraptor', 'sleeps'], ['dilophosaurus', 'sleeps']] as const)('a %s that %s stands on its ground with nothing of it in that', (kind, pose) => {
  const night = drawnNight(stage.act), clock = { seconds: 0 }
  let [low, snout, high] = [Infinity, Infinity, -Infinity]
  for (let k = 0; k < 6; k++) {
    const { act } = place(night, stage, clock, kind, pose, 90, 5, 0), a = act.breach.actors.find((x) => x.kind === kind && Math.hypot(x.at.x - act.breach.player.at.x, x.at.z - act.breach.player.at.z) < 9)!, skin = night.skin()!, way = a.lies ?? a.facing
    for (let i = 0; i < skin.length; i += 3) {
      const over = skin[i + 1]! - groundAt(act.level, { x: skin[i]!, z: skin[i + 2]! })
      low = Math.min(low, over)
      high = Math.max(high, over)
      if ((a.at.x - skin[i]!) * Math.sin(way) + (a.at.z - skin[i + 2]!) * Math.cos(way) > 0.8) snout = Math.min(snout, over)
    }
  }
  night.dispose()
  expect(low).toBeGreaterThan(-0.05)
  expect(low).toBeLessThan(0.05)
  if (pose === 'eats' || pose === 'sniffs') expect(snout).toBeLessThan(0.12)
  // The coordinating session, 2026-12-27: "legs folded under it, chin on the ground, tail round itself": it had stood on folded legs, its tail out a metre and more over the ground.
  if (pose === 'sleeps') expect(high).toBeLessThan(kind === 'velociraptor' ? 0.6 : 0.8)
})

// 2026-12-28: a gallimimus had no pose for it, and slept on its feet: a safari's herd stood about on the night it lies under the moon.
it.each(Object.keys(SPECIES))('a %s of his that sleeps on a calm night lies down', (kind) => {
  const { act, at } = stage, b = act.breach, tops = (['listens', 'lies'] as const).map((penned) => {
    const night = drawnNight(act), g = groundAt(act.level, at), body = { id: 0, kind, at, feet: g, facing: 0, mode: 'home', timer: 0, rounds: -1, pack: null, pen: null, cause: null, penned } as unknown as Actor
    for (let t = 0; t < 45; t++) night.frame({ ...act, breach: { ...b, phase: 'crossing', opening: null, actors: [body], attention: [], prowl: [], tick: (4000 + t) as typeof b.tick, player: { ...b.player, at: { x: at.x, z: at.z + 9 }, feet: g } } }, 'actor:0', t / 30)
    const top = night.skin()!.reduce((n, y, i) => (i % 3 === 1 ? Math.max(n, y - g) : n), 0)
    night.dispose()
    return top
  })
  // The plates of a stegosaurus stand up from it as it lies.
  expect(tops[1]!).toBeLessThan(tops[0]! * 0.9)
})
