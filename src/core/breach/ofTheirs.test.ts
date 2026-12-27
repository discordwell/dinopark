/** R413: what his men say by night of the animals they look after by day: whose it is, once, at its moment, and never while something is after him. */
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { LovedPen } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { OF_THEIRS } from '../data/ofTheirs.ts'
import { ROSTER } from '../data/risk.ts'
import { TICK_HZ } from '../data/scale.ts'
import { LINES, SPEECH_SOUND, lineHeard, secondsOf, waitsFor } from '../data/speech.ts'
import { SPOKEN_SECONDS } from '../data/speechSeconds.ts'
import { youSee } from '../ground/sight.ts'
import { oneNight } from '../testing/oneNight.ts'
import { spoken } from '../view/speech.ts'
import { pensOfPacks } from './animals/alongside.ts'
import { whereIs } from './atHome.ts'
import { stepOfTheirs } from './ofTheirs.ts'
import { offLook } from './usable.ts'

const act = oneNight('compact')
type Men = BreachState['withYou']
const men = (...m: number[]): Men => m as unknown as Men
const animals = act.level.animals.map((a): LovedPen => ({ pen: a.pen, species: a.species, name: 'Moss' }))
const hunter = (l: LovedPen): boolean => FB_SPECIES[l.species].tags.includes('hunter')

/** A night with nothing after him, before an animal of `kept`, `metres` off it and looking at it; null where nowhere round it is open ground with a view of it. */
function facing(level: BreachLevel, l: LovedPen, who: Men, metres: number): BreachState | null {
  const b = act.breach, calm: BreachState = { ...b, opening: null, phase: 'crossing', withYou: who, dead: [], tick: (600 * TICK_HZ) as Tick, prowl: (b.prowl ?? []).map((m) => ({ ...m, knows: 'unaware' as const })), headline: { ...b.headline, phase: 'waiting' as BreachState['headline']['phase'] }, theirs: { said: [] }, hands: { ...b.hands!, raised: 0 } }
  const w = whereIs(level, calm, l)
  if (w.is !== 'kept' && w.is !== 'pair' && w.is !== 'big') return null
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12, at = { x: w.at.x + Math.sin(a) * metres, z: w.at.z + Math.cos(a) * metres }
    for (let y = 0; y < 72; y++) {
      const player = { ...calm.player, at, yaw: (y * Math.PI) / 36, underground: null, inside: null }
      if (offLook(at, player.yaw, w.at) < 0.05 && youSee(level, player, { at: w.at })) return { ...calm, player }
    }
  }
  return null
}
/** The first animal `fits` that can be looked at so, looked after by `carer`, before the men `who`. */
function before(fits: (l: LovedPen, is: string) => boolean, carer: number, who: Men, metres = 20): { readonly level: BreachLevel; readonly b: BreachState; readonly l: LovedPen } {
  for (const a of animals) {
    const l = { ...a, carer }, level: BreachLevel = { ...act.level, kept: [l] }
    if (!fits(l, whereIs(level, act.breach, l).is)) continue
    const b = facing(level, l, who, metres)
    if (b !== null) return { level, b, l }
  }
  throw new Error('no such animal on the test night')
}
/** So many seconds of it; `change` as it goes. */
function goes(level: BreachLevel, from: BreachState, s: number, change: (b: BreachState, second: number) => BreachState = (b) => b, given: (second: number) => GameEvent[] = () => []): { readonly said: { readonly line: string; readonly by: number; readonly at: number }[]; readonly b: BreachState } {
  let b = from
  const said: { line: string; by: number; at: number }[] = []
  for (let k = 0; k < s * TICK_HZ; k++) {
    const second = k / TICK_HZ, events = k % TICK_HZ === 0 ? given(second) : []
    b = stepOfTheirs(level, change({ ...b, tick: ((from.tick as number) + k) as Tick }, second), events)
    for (const e of events) if (e.kind === 'ofTheirs') said.push({ line: e.line, by: e.by, at: Math.round(second) })
  }
  return { said, b }
}
const out = (_l: LovedPen, is: string): boolean => is === 'pair' || is === 'big'

describe('each has his own half of a sentence', () => {
  it('Okafor and Marsh before one of theirs that is out, once, and nobody before one that is another\'s or nobody\'s', () => {
    for (const who of [0, 3]) {
      const { level, b, l } = before(out, who, men(who, 1))
      expect(goes(level, b, 90).said, ROSTER[who]).toEqual([{ line: `own.${who}`, by: who, at: 0 }])
      expect(goes({ ...level, kept: [{ ...l, carer: 1 }] }, b, 5).said).toEqual([])
      const { carer: _, ...nobodys } = l
      expect(goes({ ...level, kept: [nobodys] }, b, 5).said).toEqual([])
      expect(goes({ ...level, kept: undefined }, b, 5).said).toEqual([])
    }
  }, 60_000)

  it('Lindqvist before his hunter; by radio he and Reyes only as their own call', () => {
    const { level, b, l } = before((x, is) => hunter(x) && out(x, is), 5, men(5, 1))
    expect(goes(level, b, 5).said).toEqual([{ line: 'own.5', by: 5, at: 0 }])
    // With another man near, he has to have heard it.
    const far = { ...b, withYou: men(0, 1, 5) }
    expect(goes(level, far, 5).said).toEqual([])
    const calls = (x: BreachState, s: number): BreachState => ({ ...x, homes: [{ pen: l.pen, does: 'quiet', still: 9, since: x.tick, ...(s === 2 ? { called: x.tick } : { called: 1 as Tick }) }] })
    expect(goes(level, far, 5, calls).said).toEqual([{ line: 'own.5', by: 5, at: 2 }])
    expect(goes({ ...level, kept: [{ ...l, carer: 1 }] }, far, 5, calls).said).toEqual([{ line: 'own.1', by: 1, at: 2 }])
    // Nobody answers for a man who is dead.
    expect(goes({ ...level, kept: [{ ...l, carer: 1 }] }, { ...far, withYou: men(0, 5) }, 5, calls).said).toEqual([])
  }, 60_000)

  it('a pair that gives him up is answered by radio, once it is quiet or not at all; two that keep in touch only by the man who is near', () => {
    const { level, b, l } = before((x, is) => hunter(x) && is === 'pair', 1, men(0, 1)), pens = pensOfPacks(level), a = b.actors.find((x) => x.pack !== null && pens.get(x.pack) === l.pen)!
    const voice = (what: 'givesUp' | 'contact') => (s: number): GameEvent[] => (s === 1 ? [{ kind: 'prowl', pack: a.pack!, actor: a.id, at: b.player.at, what }] : [])
    const until = (end: number) => (x: BreachState, s: number): BreachState => ({ ...x, prowl: b.prowl!.map((m) => (m.pack === a.pack ? { ...m, knows: s < end ? 'coming' as const : 'unaware' as const } : m)) })
    expect(goes(level, b, 20, (x) => x, voice('givesUp')).said).toEqual([{ line: 'own.1', by: 1, at: 1 }])
    expect(goes(level, b, 20, until(3), voice('givesUp')).said).toEqual([{ line: 'own.1', by: 1, at: 3 + OF_THEIRS.over.danger }])
    expect(goes(level, b, 20, until(12), voice('givesUp')).said).toEqual([])
    expect(goes(level, b, 20, (x) => x, voice('contact')).said).toEqual([])
    expect(goes(level, { ...b, withYou: men(1, 0) }, 20, (x) => x, voice('contact')).said).toEqual([{ line: 'own.1', by: 1, at: 1 }])
  }, 60_000)
})

describe('the gun', () => {
  const raise = (from: number, to = Infinity) => (b: BreachState, s: number): BreachState => ({ ...b, hands: { ...b.hands!, raised: s >= from && s < to ? 1 : 0 } })
  it('comes up at one of the near man\'s: he says whose it is in that moment, or not at all', () => {
    const { level, b } = before(out, 2, men(2, 1)), said = goes(level, b, 40, raise(35)).said
    expect(said.find((s) => s.line === 'mine')).toEqual({ line: 'mine', by: 2, at: 35 })
    // Half a minute has to have gone by since the last; and what could not be said then is not said later.
    const late = goes(level, { ...b, theirs: { said: ['own.2'], last: b.tick } }, 50, raise(10)).said
    expect(late).toEqual([])
    expect(waitsFor('mine.2')).toBe(0)
    expect(spoken({ ...act, breach: b }, [{ kind: 'ofTheirs', line: 'mine', by: 2 }], []).map((c) => [c.line, c.after])).toEqual([['mine.2', 0]])
  }, 60_000)

  it('comes down again without a shot: he has seen that; and has not, where there was one or it is up yet', () => {
    const { level, b } = before(out, 2, men(2, 1)), done = { ...b, theirs: { said: ['own.2'] } }
    expect(goes(level, done, 80, raise(1, 6)).said).toEqual([{ line: 'mine', by: 2, at: 1 }, { line: 'saw', by: 2, at: 31 }])
    expect(goes(level, done, 80, raise(1)).said.map((s) => s.line)).toEqual(['mine'])
    const shot: GameEvent = { kind: 'shot', from: b.player.at, to: b.player.at, hit: null }
    expect(goes(level, done, 80, raise(1, 6), (s) => (s === 3 ? [shot] : [])).said.map((s) => s.line)).toEqual(['mine'])
  }, 60_000)

  it('has killed it: he asks for a minute, once it is quiet, and nothing comes of it', () => {
    const { level, b, l } = before((x, is) => hunter(x) && is === 'pair', 2, men(2, 1)), pens = pensOfPacks(level), a = b.actors.find((x) => x.pack !== null && pens.get(x.pack) === l.pen)!
    const done = { ...b, theirs: { said: ['own.2', 'mine'] } }, fell: GameEvent = { kind: 'actorDown', actor: a.id, by: 'you' }
    const { said, b: end } = goes(level, done, 20, (x) => x, (s) => (s === 2 ? [fell] : []))
    expect(said).toEqual([{ line: 'minute', by: 2, at: 5 }])
    const { theirs: _t, ...rest } = end, { theirs: _u, ...was } = done
    expect(rest).toEqual({ ...was, tick: end.tick })
    // Another's man says nothing of it, and nor does he of one a guard shot.
    expect(goes(level, { ...done, withYou: men(1, 2) }, 20, (x) => x, (s) => (s === 2 ? [fell] : [])).said).toEqual([])
    expect(goes(level, done, 20, (x) => x, (s) => (s === 2 ? [{ ...fell, by: 'member' }] : [])).said).toEqual([])
  }, 60_000)
})

it('of a dead man\'s another says whose it was', () => {
  const { level, b } = before(out, 2, men(3, 1)), dead = { ...b, dead: men(2) }
  expect(goes(level, dead, 40).said).toEqual([{ line: 'was', by: 3, at: 0 }])
  expect(goes(level, b, 5).said).toEqual([])
  const [cue] = spoken({ ...act, breach: dead }, [{ kind: 'ofTheirs', line: 'was', by: 3, of: 2 }], [])
  expect(lineHeard(cue!.line!)).toBe('one of your guards, on your radio: "That one was Dana\'s."')
}, 60_000)

it('nothing is said while something is after him, below ground, over another line, or on a night that began without it', () => {
  const { level, b } = before(out, 0, men(0, 1)), pack = b.actors.find((a) => a.pack !== null)!.pack
  expect(goes(level, b, 3).said).toHaveLength(1)
  expect(goes(level, { ...b, prowl: b.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'coming' as const } : m)) }, 3).said).toEqual([])
  expect(goes(level, { ...b, headline: { ...b.headline, phase: 'striking' } }, 3).said).toEqual([])
  expect(goes(level, { ...b, player: { ...b.player, underground: level.animals[0]!.pen } }, 3).said).toEqual([])
  expect(goes(level, b, 20, (x) => x, (s) => (s === 0 ? [{ kind: 'manHeard', by: 1 }] : [])).said.map((s) => s.at)).toEqual([OF_THEIRS.over.short])
  const { theirs: _, ...begun } = b
  expect(goes(level, begun, 3).said).toEqual([])
}, 60_000)

it('every line has a recording of its own, by the man who says it, names no animal, and is short', () => {
  const ours = Object.entries(LINES).filter(([id]) => /^(own|mine|saw|minute|was)\./.test(id))
  expect(ours).toHaveLength(6 + 3 * 6 + 30)
  for (const [id, line] of ours) {
    expect(line.by, id).toBe(Number(id.split('.').at(-1)))
    expect(SPOKEN_SECONDS[id], id).toBeDefined()
    expect(secondsOf(id), id).toBeGreaterThan(0.4)
    expect(secondsOf(id), id).toBeLessThan(3.2)
    expect(waitsFor(id), id).toBeLessThanOrEqual(SPEECH_SOUND.waits.still)
  }
})
