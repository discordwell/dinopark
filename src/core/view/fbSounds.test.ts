import { describe, expect, it } from 'vitest'
import type { SoundCue, SoundName } from '../../contract/view.ts'
import type { Seed } from '../../contract/ids.ts'
import { ICE_AGE } from '../data/frontBack.ts'
import { DAY_VOICES } from '../data/sound.ts'
import { nightOf, nightReportOf } from '../frontback/night.ts'
import { PLAYER, newMemo, stakeClick, type PlayerName } from '../frontback/players.ts'
import { followerMove, playFollower } from '../testing/fbPlay.ts'
import { flowAct, flowAnswer, flowMorning, flowRead, flowRunDay, flowStart, flowTick, type Flow } from './fbFlow.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { runDay } from '../frontback/day.ts'
import { xOf, yOf } from '../frontback/park.ts'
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
  it('tolls once as one of the lost is opened from their sign, not the click of any other card (R137)', () => {
    expect(fbHandSounds(idle, { ...idle, lost: true }, false).map((c) => c.sound)).toEqual(['ui.lost'])
    expect(fbHandSounds({ ...idle, lost: true }, { ...idle, lost: true }, false)).toEqual([])
    expect(fbHandSounds({ ...idle, lost: true }, idle, false)).toEqual([])
  })
  it('hears the advisor say something new', () => {
    expect(fbHandSounds(idle, { ...idle, line: 'b' }, false).map((c) => c.sound)).toEqual(['advisor.say'])
    // Round six's morning tape: after each of your own clicks his next line bloops was a tic; it is read.
    expect(fbHandSounds(idle, { ...idle, line: 'b' }, true)).toEqual([])
  })
})

// Round six (R136; stranger L on the morning: "the pens mending" heard nothing): a pen that mends is heard
// mending, where it stands, at the day's end it mends on, the first few of a day's end each once.
describe('the morning after heard (round six)', () => {
  /** The follower's park cut by its parts, its night contained with nobody lost, and the morning after. */
  const morning = (): Flow => {
    let cut = playFollower(2, (g) => g.beat.kind === 'build' && g.park.project)
    for (let i = 0; i < ICE_AGE.parts.length && cut.beat.kind === 'build'; i++) cut = flowAct(cut, stakeClick(cut.park)!)!
    const night = nightOf(cut.park, cut.seed as Seed)
    if (night.act.act !== 'breach') throw new Error('no breach')
    const { level, park } = night.act
    const report = nightReportOf(cut.park, level, {
      ending: 'contain', valuationM: 0, sold: false, sharePercent: 0, hits: [], reloads: 0, breachSeconds: 0, causedShare: 1,
      fates: park.detail.map((m) => ({ member: m.id, name: m.name, fate: 'survived' as const })),
    })
    return flowMorning(cut, report)!
  }

  it('sounds each broken pen as it mends, at its pen', () => {
    let f = morning()
    const broken = f.park.broken
    expect(broken.length).toBeGreaterThan(0)
    const mended: { pen: number; at: { x: number; z: number } | null }[] = []
    for (let moves = 0; moves < 20_000 && f.park.broken.length > 0; moves++) {
      const next = followerMove(f) ?? flowRead(f)
      for (const c of fbSoundsFor(f, next)) if (c.sound === 'build.mend') mended.push({ pen: -1, at: c.at })
      for (const id of f.park.broken.filter((id) => !next.park.broken.includes(id))) mended.push({ pen: id, at: null })
      f = next
    }
    const sounds = mended.filter((m) => m.pen === -1)
    const pens = mended.filter((m) => m.pen !== -1).map((m) => m.pen)
    expect(pens.sort()).toEqual([...broken].sort())
    expect(sounds.length).toBeGreaterThanOrEqual(Math.min(broken.length, DAY_VOICES.mendMost))
    expect(sounds.length).toBeLessThanOrEqual(broken.length)
    for (const s of sounds) expect(s.at).not.toBeNull()
  }, 60_000)

  it('sounds the mammoths once, the step they land, on their ground (R138)', () => {
    // The flow does not yet run the open park's days (lane/builder 2f12206e: flowRunDay refuses a park
    // that is over), so the days run by core's runDay, as the flow will run them.
    let f = morning()
    while (f.beat.kind !== 'build') f = followerMove(f) ?? flowRead(f)
    for (let click = stakeClick(f.park); click; click = stakeClick(f.park)) f = flowAct(f, click)!
    let park = f.park
    const heard: SoundCue[] = []
    for (let days = 0; days < 30 && !park.herd; days++) {
      const next = runDay(park).park
      heard.push(...fbSoundsFor({ ...f, park }, { ...f, park: next }).filter((c) => c.sound === 'park.mammoths'))
      park = next
    }
    const herd = park.herd
    expect(herd).not.toBeNull()
    expect(heard.length).toBe(1)
    const at = heard[0]!.at!
    const xs = herd!.cells.map(xOf)
    const zs = herd!.cells.map(yOf)
    expect(at.x / CELL_WORLD_METRES).toBeGreaterThanOrEqual(Math.min(...xs))
    expect(at.x / CELL_WORLD_METRES).toBeLessThanOrEqual(Math.max(...xs) + 1)
    expect(at.z / CELL_WORLD_METRES).toBeGreaterThanOrEqual(Math.min(...zs))
    expect(at.z / CELL_WORLD_METRES).toBeLessThanOrEqual(Math.max(...zs) + 1)
    // Once landed, never again.
    const after = runDay(park).park
    expect(fbSoundsFor({ ...f, park }, { ...f, park: after }).some((c) => c.sound === 'park.mammoths')).toBe(false)
  }, 120_000)
})
