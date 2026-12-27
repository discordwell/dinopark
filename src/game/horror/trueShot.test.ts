/**
 * 2026-12-24 (playtest far-2: three rounds into the middle of a dilophosaurus, "no effect, no hit, no sign why"): the body a round meets
 * (src/core/breach/nightBody.ts) is the body the picture shows. The worst places of the table tools/actors/true-shot.ts prints, as main had them: up to
 * 95 of 100 parts of a drawn animal that no round met, and up to twenty-nine times its size of empty air round it that every round "hit". A hand's width is let go,
 * and with it a foot in its swing, which is met anywhere in it.
 */
import { describe, expect, it } from 'vitest'
import { drawnNight } from '../../../tools/actors/drawnBody.ts'
import { openStage, place, told } from '../../../tools/actors/trueShot.ts'

const stage = openStage()
/** Kind, pose, from how far round it (degrees), metres. */
const WORST = [
  ['dilophosaurus', 'looks', 0, 2], ['dilophosaurus', 'tracks', 0, 5], ['dilophosaurus', 'sleeps', 180, 10], ['dilophosaurus', 'eats', 45, 5], ['dilophosaurus', 'coils', 180, 2],
  ['velociraptor', 'walks', 0, 5], ['velociraptor', 'sniffs', 0, 5], ['velociraptor', 'sleeps', 90, 5], ['velociraptor', 'comes', 0, 5], ['velociraptor', 'growls', 90, 5], ['velociraptor', 'screams', 0, 3], ['dilophosaurus', 'screams', 45, 5],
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
