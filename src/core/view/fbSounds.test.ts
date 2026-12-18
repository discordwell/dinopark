import { describe, expect, it } from 'vitest'
import type { SoundName } from '../../contract/view.ts'
import { PLAYER, newMemo, type PlayerName } from '../frontback/players.ts'
import { followerMove } from '../testing/fbPlay.ts'
import { flowAct, flowAnswer, flowRead, flowRunDay, flowStart, flowTick, type Flow } from './fbFlow.ts'
import { fbHandSounds, fbSoundsFor, type FbHand } from './sounds.ts'

/** Every cue the flow sounds from the first letter to the cut, as `player` plays it on `seed`. */
function heard(seed: number, player: PlayerName = 'follower', answer: 'stun' | 'lethal' = 'stun'): { sounds: SoundName[]; end: Flow } {
  let f = flowStart(seed)
  const memo = newMemo()
  const sounds: SoundName[] = []
  for (let moves = 0; moves < 20_000 && f.beat.kind !== 'end'; moves++) {
    let next: Flow | null
    if (player === 'follower' && answer === 'stun') next = followerMove(f)
    else {
      const b = f.beat
      if (b.kind === 'day' && b.waiting) next = flowAnswer(f, b.waiting.answers.find((a) => a.rounds === answer) ?? b.waiting.answers[0]!)
      else if (b.kind === 'build') {
        const click = PLAYER[player](f.park, memo)
        next = (click && flowAct(f, click)) ?? flowRunDay(f)
      } else next = followerMove(f) ?? (b.kind === 'closing' || b.kind === 'day' ? flowTick(f, 0.25) : flowRead(f))
    }
    if (!next) break
    sounds.push(...fbSoundsFor(f, next).map((c) => c.sound))
    f = next
  }
  return { sounds, end: f }
}

describe('the builder of 04 heard (round five; stranger I: "The builder made no sound in 2 h 24 min")', () => {
  // The stranger's list (docs/proof/sound/day.md, step 1): each moment of the first half that was silent.
  it('sounds every moment the first half shows, from the first letter put away to the cut', () => {
    const { sounds, end } = heard(1)
    expect(end.beat.kind).toBe('end')
    for (const moment of ['ui.card', 'build.pen', 'build.path', 'build.yard', 'build.station', 'build.control', 'build.shelter', 'park.star', 'park.chime', 'park.crowd', 'ui.cash', 'verdict.met', 'ui.letter', 'park.siren', 'park.gasp', 'day.stun'] as const) {
      expect(sounds, moment).toContain(moment)
    }
  })

  // The follower stakes no part of the Ice Age before its cut; the optimiser and the careful player do.
  it('sounds the Ice Age staked, an armoury certified and a star lost, as the optimiser and the careful player meet them', () => {
    const all = [...heard(1, 'careful').sounds, ...heard(1, 'optimiser').sounds]
    for (const moment of ['build.stake', 'build.armoury', 'park.starLost'] as const) expect(all, moment).toContain(moment)
  })

  it('answers a lethal breakout with its own sound, not the stun', () => {
    const seeds = [1, 2, 3, 4, 5]
    const all = seeds.flatMap((s) => heard(s, 'optimiser', 'lethal').sounds)
    expect(all).toContain('day.lethal')
    expect(all).not.toContain('day.stun')
  })

  it('stamps a round met late, short or bridged with its own phrase, never the met one', () => {
    const all = new Set([1, 2, 3, 4, 5, 6, 7, 8].flatMap((s) => (['follower', 'optimiser', 'careful'] as const).flatMap((p) => heard(s, p).sounds)))
    expect([...all].filter((s) => s.startsWith('verdict.')).length).toBeGreaterThanOrEqual(2)
  })

  it('sounds nothing on the click that brings the night: the night answers it', () => {
    let f = flowStart(1)
    for (let i = 0; i < 20_000 && f.beat.kind !== 'end'; i++) {
      const next = followerMove(f)
      if (!next) break
      if (next.beat.kind === 'end') expect(fbSoundsFor(f, next)).toEqual([])
      f = next
    }
    expect(f.beat.kind).toBe('end')
  })
})

describe('the hand heard', () => {
  const idle: FbHand = { held: null, turn: 'south', hover: null, ok: null, inspecting: null, line: 'a' }
  const holding: FbHand = { ...idle, held: 'pen:stegosaurus', hover: 10, ok: true }
  it('picks, turns, and crosses from good ground to refused ground and back, each its own sound', () => {
    expect(fbHandSounds(idle, holding, false).map((c) => c.sound)).toEqual(['ui.pick'])
    expect(fbHandSounds(holding, { ...holding, turn: 'west' }, false).map((c) => c.sound)).toEqual(['ui.turn'])
    expect(fbHandSounds(holding, { ...holding, hover: 11, ok: false }, false).map((c) => c.sound)).toEqual(['hand.no'])
    expect(fbHandSounds({ ...holding, ok: false }, { ...holding, hover: 12 }, false).map((c) => c.sound)).toEqual(['hand.ok'])
    // Moving over ground of the same answer is silent: no tick on every cell.
    expect(fbHandSounds(holding, { ...holding, hover: 13 }, false)).toEqual([])
  })
  it('hears a part put back, but not the hand emptied by placing it', () => {
    expect(fbHandSounds(holding, idle, false).map((c) => c.sound)).toEqual(['ui.click'])
    expect(fbHandSounds(holding, idle, true)).toEqual([])
  })
  it('hears the advisor say something new', () => {
    expect(fbHandSounds(idle, { ...idle, line: 'b' }, false).map((c) => c.sound)).toEqual(['advisor.say'])
  })
})
