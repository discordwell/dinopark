/**
 * 05 rule 3, R140 (src/core/guardScene.ts): the rules' `guardSaves` alone decides which of Astra's sequences plays, from its
 * side (`from`) and the ground it measured (`clear`), so the eye, the ear (sound's `shotFrom`) and the row agree.
 */
import { describe, expect, it } from 'vitest'
import { GUARD_SCENE, WITNESS } from './data/look.ts'
import { GUARD_SCENE_LONGEST, guardDown, guardSceneOf, guardSceneSeconds, guardShots } from './guardScene.ts'
import { memberId } from './ids.ts'

const open = { left: 20, right: 20, ahead: 20, behind: 20 }
const raptor = 'animal.velociraptor'

describe('the man who saves you: which scene plays', () => {
  // Sound, asks/actors.md 03:40Z (1): the art mirrored by roster place while the ear placed his shot by the rules' side,
  // so about half the scenes showed him running in from one side while he was heard firing from the other.
  it('brings him in from your left where it is open, whatever side the rules heard him from; a large animal\'s from the rules\' side', () => {
    // Round twelve (stranger P: "only once did I see the guard arrive before he died"): from behind he was not seen until he
    // was past your shoulder. Round fifteen (stranger T): he keeps to his side of your look, so from your left he and the
    // raptor fall left of your rifle (GUARD_SCENE.frame).
    for (const member of [0, 1, 2, 3, 4, 5].map(memberId)) {
      for (const from of ['left', 'right', 'behind'] as const) {
        const scene = guardSceneOf({ member, from, clear: open }, raptor)
        expect(scene).toMatchObject({ mirror: false, fits: true })
        expect(scene?.kind === 'pack' && ['saveSide', 'saveAhead'].includes(scene.clip)).toBe(true)
      }
      expect(guardSceneOf({ member, from: 'right', clear: open, stunSeconds: GUARD_SCENE.stunSeconds }, 'animal.triceratops')?.mirror).toBe(true)
      expect(guardSceneOf({ member, from: 'left', clear: open, stunSeconds: GUARD_SCENE.stunSeconds }, 'animal.triceratops')?.mirror).toBe(false)
    }
  })

  it('plays, of the sequences from that side, those the ground holds, by the man; the nearest to fitting when none does', () => {
    // Open all round: both side sequences, one man each.
    const clips = new Set([0, 1].map((m) => guardSceneOf({ member: memberId(m), from: 'left', clear: open }, raptor)).map((s) => s?.kind === 'pack' && s.clip))
    expect(clips).toEqual(new Set(['saveSide', 'saveAhead']))
    // saveAhead runs in from 8.9 m to the side: 7 m open there leaves only saveSide (6.1 m), for every man.
    for (const m of [0, 1, 2]) expect(guardSceneOf({ member: memberId(m), from: 'right', clear: { ...open, left: 7 } }, raptor)).toMatchObject({ clip: 'saveSide', mirror: false, fits: true })
    // Your left closed and your right open: from the right.
    expect(guardSceneOf({ member: memberId(0), from: 'left', clear: { ...open, left: 3 } }, raptor)).toMatchObject({ mirror: true, fits: true })
    expect(guardSceneOf({ member: memberId(0), from: 'right', clear: { ...open, right: 6 }, stunSeconds: GUARD_SCENE.stunSeconds }, 'animal.triceratops')).toMatchObject({ mirror: false, fits: true })
    // Neither side open: past your shoulder, where that is.
    expect(guardSceneOf({ member: memberId(0), from: 'left', clear: { left: 3, right: 3, ahead: 10, behind: 4 } }, raptor)).toMatchObject({ clip: 'saveShoulder', fits: true })
    // Hemmed in: nothing fits, and the scene still plays, the one that falls least short (saveShoulder's, 2.5 m short ahead).
    expect(guardSceneOf({ member: memberId(0), from: 'left', clear: { left: 3, right: 3, ahead: 4, behind: 0 } }, raptor)).toMatchObject({ clip: 'saveShoulder', fits: false })
    // The scene stands GUARD_SCENE.frame's metre further off: saveSide's 5.9 m ahead needs 6.9.
    expect(guardSceneOf({ member: memberId(0), from: 'left', clear: { ...open, ahead: 6.5 } }, raptor)).not.toMatchObject({ clip: 'saveSide', fits: true })
    // The dilophosaurus's sweeps are its own (its sail and spit on the far side).
    expect(guardSceneOf({ member: memberId(0), from: 'left', clear: { ...open, right: 5.6 } }, 'animal.dilophosaurus')).toMatchObject({ clip: 'saveAhead', fits: true })
  })

  // Sound, asks/actors.md 03:40Z (3): the rules' stunned timer ran 23.8 s from the hit, the art's fall, hold and rise 26.95 s.
  it('holds a large animal for the rest of the rules\' stun after its fall, so it rises as the rules stand it up', () => {
    const scene = guardSceneOf({ member: memberId(0), from: 'left', clear: open, stunSeconds: GUARD_SCENE.stunSeconds }, 'animal.apex')
    if (scene?.kind !== 'stun') throw new Error('the apex is stunned')
    expect(guardDown(scene) + scene.holdSeconds + GUARD_SCENE.riseSeconds).toBeCloseTo(GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds, 9)
  })

  // Round eleven, found staging the scenes: the rules held other hits off 3.25 s while saveAhead has both down at 3.35 s, so a
  // second hit could land before the first scene's bodies were down. Round twelve: one clock, the scene's.
  it('holds every scene until both are down and the screen has let go, and the longest covers them all', () => {
    for (const clip of ['saveSide', 'saveShoulder', 'saveAhead'] as const)
      for (const mirror of [false, true]) {
        const scene = { kind: 'pack', hunter: raptor, clip, mirror, fits: true } as const
        expect(guardSceneSeconds(scene)).toBeGreaterThanOrEqual(guardDown(scene) + WITNESS.outSeconds)
        expect(GUARD_SCENE_LONGEST).toBeGreaterThanOrEqual(guardSceneSeconds(scene))
      }
    const stun = guardSceneOf({ member: memberId(0), from: 'left', clear: open, stunSeconds: GUARD_SCENE.stunSeconds }, 'animal.apex')!
    expect(GUARD_SCENE_LONGEST).toBeGreaterThanOrEqual(guardSceneSeconds(stun))
  })

  it('draws no scene for an animal Astra drew none for', () => {
    expect(guardSceneOf({ member: memberId(0), from: 'left', clear: open }, 'animal.compy')).toBeNull()
  })

  it('fires once in saveShoulder and twice in the others', () => {
    const shots = (clip: 'saveSide' | 'saveShoulder' | 'saveAhead') => guardShots({ kind: 'pack', hunter: raptor, clip, mirror: false, fits: true })
    expect(shots('saveShoulder')).toEqual([GUARD_SCENE.windUp])
    expect(shots('saveSide')).toEqual([GUARD_SCENE.windUp, GUARD_SCENE.windUp + GUARD_SCENE.beats.saveSide.again])
  })
})
