/**
 * Round six (05 rules 6, 7 and 11, gameplay thirteen): the job by ear. A job is a 3 s pull; its horn calls the
 * packs in its earshot one blast each, JOB.callGapSeconds apart; each pack called answers from where it is; the
 * last socket sounds the siren; a rack's rounds are counted as taken.
 */
import { describe, expect, it } from 'vitest'
import { heardWords } from '../../core/data/heardWords.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { SoundCue } from '../../contract/view.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { packsInEarshot } from '../../core/breach/power.ts'
import { detailAtDoor } from '../../core/breach/start.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Collider } from '../../core/geom/shapes.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { JOB } from '../../core/data/breach.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { VOICES } from '../../core/data/sound.ts'
import { cellCentreWorld } from '../../core/ids.ts'
import { cutAt } from '../../core/testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../../core/testing/referenceParks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { soundsFor } from '../../core/view/sounds.ts'
import { sceneOf } from './scene.ts'

const hearing = { actorAt: () => ({ x: 1, z: 1 }), packAt: () => null, armed: true }
const one = (e: object): SoundCue[] => soundsFor([e] as unknown as GameEvent[], hearing)

describe('the job by ear (round six)', () => {
  // Sound eight (stranger P: "job.horn:0 plays at each relay but I never heard a horn"): a horn that called nothing was
  // a cough under the night's bed, named as a horn. Nothing is heard after the clunk when nothing is coming.
  it('hears a pulled job as the lever home and its socket, a step higher each socket, and nothing more when it calls nothing', () => {
    const pulled = (packs: number, done: number) => one({ kind: 'jobPulled', job: 3, at: { x: 4, z: 5 }, packs, done, needed: 4 })
    expect(pulled(2, 1)).toEqual([{ sound: 'job.done', at: { x: 4, y: 0, z: 5 }, volume: 1, count: 1 }])
    expect(pulled(0, 3)).toEqual([{ sound: 'job.done', at: { x: 4, y: 0, z: 5 }, volume: 1, count: 3 }])
  })

  it('hears each blast of the horn as one, after the lever; the pack it called answers from the scene, not its warning', () => {
    const blast = one({ kind: 'noise', noise: { kind: 'relay', at: { x: 3, z: 3 }, cells: 2 } })
    expect(blast).toEqual([{ sound: 'job.horn', at: { x: 3, y: 0, z: 3 }, volume: 1, count: 1, after: VOICES.jobHorn.afterSeconds }])
    expect(VOICES.jobHorn.answerSeconds).toBeGreaterThanOrEqual(VOICES.jobHorn.blastSeconds)
    expect(one({ kind: 'attention', actor: 4, at: { x: 30, z: -2 }, state: 'warning', by: 'relay' })).toEqual([])
    expect(one({ kind: 'attention', actor: 4, at: { x: 30, z: -2 }, state: 'warning', by: 'sight' }).map((c) => c.sound)).toEqual(['animal.hiss'])
  })

  it('sounds the siren from the shelter at the last socket, and no door at your hand', () => {
    const last = soundsFor([{ kind: 'lastSocket', at: { x: 100, z: 40 } }, { kind: 'doorOpen' }] as unknown as GameEvent[], hearing)
    expect(last).toEqual([{ sound: 'night.siren', at: { x: 100, y: 0, z: 40 }, volume: 1 }])
  })

  // Found reading round six's events: a rack drawn for 2 rounds into a rifle holding 6 clicked 6 rounds in,
  // because the cue counted the rifle's load (`rounds`) and not what was taken.
  it('counts the rounds a rack gives as taken, not the rifle\'s load', () => {
    expect(one({ kind: 'refilled', rounds: 6, flares: 0, taken: 2 })).toEqual([{ sound: 'rack.take', at: null, volume: 1, count: 2 }])
  })
})

/** The packs (by voice) the scene hears called by a horn: the engine answers each the frame it first is. */
function calledPacks(state: BreachAct): Set<number> {
  const scene = sceneOf(state, null)
  return new Set(scene.kind === 'night' ? scene.animals.filter((a) => a.called && a.voice !== undefined).map((a) => a.voice!) : [])
}

// Found by playing the reference parks through the rules: the pack a blast calls is often a job's guard already
// warning at you (05 rule 12), so its attention event never comes and an answer keyed to it was silent.
describe('the horn on a reference park, through the view (round six)', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`${name}: a job's blasts are its packs, ${JOB.callGapSeconds} s apart, and each blast's pack answers`, () => {
      const act = cutAt(buildReferencePark(name)).act
      if (act.act !== 'breach') throw new Error('no night')
      const { level } = act
      const b0 = { ...act.breach, phase: 'crossing' as const, opening: null }
      const job = [...level.relays].map((r) => ({ r, packs: packsInEarshot(b0, r).length })).sort((x, y) => y.packs - x.packs)[0]!
      expect(job.packs, `${name} has a job that calls`).toBeGreaterThan(0)
      // Hold E at the lever (the rules take it from the box's faces: stand at its middle), then step away home so nothing comes for you.
      let state: BreachAct = { ...act, breach: { ...b0, player: { ...b0.player, at: job.r.box, inside: null, underground: null } } }
      const heard: { t: number; cue: SoundCue }[] = []
      const answered: number[] = []
      let called = calledPacks(state)
      let pulled: Extract<GameEvent, { kind: 'jobPulled' }> | null = null
      for (let t = 0; t < (JOB.pullSeconds + 1 + job.packs * JOB.callGapSeconds + 2) * TICK_HZ; t++) {
        const next = advanceBreach(state, { ...IDLE_INPUT, use: pulled === null })
        if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
        state = next.state
        pulled ??= next.events.find((e): e is Extract<GameEvent, { kind: 'jobPulled' }> => e.kind === 'jobPulled') ?? null
        if (pulled && state.breach.player.at === job.r.box) state = { ...state, breach: { ...state.breach, player: { ...state.breach.player, at: cellCentreWorld(level.door, level.cellWorldMetres) } } }
        for (const cue of breachView(state, next.events).sounds) heard.push({ t: t / TICK_HZ, cue })
        const now = calledPacks(state)
        for (const voice of now) if (!called.has(voice)) answered.push(t / TICK_HZ)
        called = now
      }
      expect(pulled?.packs).toBe(job.packs)
      expect(heard.filter((h) => h.cue.sound === 'job.done')).toHaveLength(1)
      const blasts = heard.filter((h) => h.cue.sound === 'job.horn')
      expect(blasts.map((h) => h.cue.count)).toEqual(Array.from({ length: job.packs }, () => 1))
      for (let i = 1; i < blasts.length; i++) expect(blasts[i]!.t - blasts[i - 1]!.t).toBeCloseTo(JOB.callGapSeconds, 1)
      // The first blast's pack answers on its tick; a later blast answers when it calls a pack not already coming for
      // you (a pack that has turned on you is not called again), and nothing answers between blasts.
      expect(answered[0], `${name}: the first blast answered`).toBe(blasts[0]!.t)
      for (const t of answered) expect(blasts.map((b) => b.t), `${name}: an answer at ${t} s`).toContain(t)
    })
  }
})

describe('a death always answers a shot (round six, step 2, with actors)', () => {
  const down = (by?: 'you' | 'member'): GameEvent => ({ kind: 'actorDown', actor: 7 as never, ...(by ? { by } : {}) })
  it('an animal you shot dies where it fell, your shot already heard', () => {
    expect(soundsFor([down()], hearing).map((c) => c.sound)).toEqual(['animal.die'])
    expect(soundsFor([down('you')], hearing).map((c) => c.sound)).toEqual(['animal.die'])
  })
  // Actors' downs.ts on round six's rules: a man who lived a raptor's hit took it down 2 s later with no scene, and its
  // death came from nothing. Sound seven: a man takes one down only in his scene (guardSaves), which opens on his rifle
  // and ends with both down; the rules' drop of it after is silent (hurt.test.ts hears it through the rules).
  it('an animal a man took down died to his rifle in his scene, his shot first and its death at both down', () => {
    expect(soundsFor([down('member')], hearing)).toEqual([])
    const save: GameEvent = { kind: 'guardSaves', member: 0 as never, by: 7 as never, at: { x: 0, z: -3 }, from: 'left', shotFrom: { x: -8, z: 1 }, clear: { left: 9, right: 9, ahead: 9, behind: 9 }, downInSeconds: 2.2, sceneSeconds: 3.25 }
    const cues = soundsFor([save], hearing)
    const rifle = cues.find((c) => c.sound === 'member.rifle')!
    const death = cues.find((c) => c.sound === 'animal.die')!
    expect(rifle.at).toEqual({ x: -8, y: 0, z: 1 })
    expect(death.at).not.toBeNull()
    expect(rifle.after).toBeLessThan(death.after!)
  })
})

// Sound eight (stranger P: "radio.rollCall at the door carried no words I could hear"): the roll call says who is with you
// without words, one man keying his radio twice for each of the detail with you at the door, and the channel left open
// after them when any was taken. Read from the level's lines until the event carries the counts.
describe('the roll call by count (sound eight)', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`${name}: one answer for each man with you at the door, and the open channel only for one taken`, () => {
      const act = cutAt(buildReferencePark(name)).act
      if (act.act !== 'breach') throw new Error('no night')
      const { level } = act
      const cues = soundsFor([{ kind: 'rollCall', lines: level.rollCall }] as GameEvent[], hearing)
      const withYou = detailAtDoor(level, act.breach.waiting).withYou.length
      const taken = level.rollCall.filter((l) => !/, with you[.,]/.test(l) && !/Not on the island\.$/.test(l)).length
      expect(cues[0]).toMatchObject({ sound: 'radio.rollCall', count: withYou })
      expect(cues.slice(1).map((c) => c.count)).toEqual(taken > 0 ? [0] : [])
      expect(level.rollCall.length, `${name}: ${level.rollCall.join(' | ')}`).toBeGreaterThan(0)
    })
  }
})

// Sound eight (gameplay's `blocked`, 217fa19c; stranger M ran in place at the lake's edge "with no bump or sound"): a step
// that goes nowhere is heard through the rules and the view, a wade against the water and a bump against anything solid,
// about once a stride and never while the step goes.
describe('a step that goes nowhere, by ear (sound eight)', () => {
  const base = corridorLevel()
  const start = corridorBreachState(base)
  const wall = (id: string): Collider => ({ id, shape: { kind: 'box', min: { x: start.player.at.x + 1, z: start.player.at.z - 5 }, max: { x: start.player.at.x + 2, z: start.player.at.z + 5 } }, blocksMove: true, blocksSight: true })
  const heard = (collider: Collider | null, seconds: number): SoundCue[] => {
    const act = cutAt(buildReferencePark(REFERENCE_PARK_NAMES[0]!)).act
    if (act.act !== 'breach') throw new Error('no night')
    const level: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: collider ? [collider] : [] } }
    let state: BreachAct = { ...act, level, breach: { ...corridorBreachState(level), player: { ...start.player, yaw: -Math.PI / 2 } } }
    const cues: SoundCue[] = []
    for (let t = 0; t < seconds * TICK_HZ; t++) {
      const next = advanceBreach(state, { ...IDLE_INPUT, moveZ: 1 })
      if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
      state = next.state
      cues.push(...breachView(state, next.events).sounds.filter((c) => c.sound.startsWith('step.bump')))
    }
    return cues
  }
  it('against a wall, a bump; against the water, a wade; in the open, neither', () => {
    const solid = heard(wall('wall'), 3)
    expect(solid.length).toBeGreaterThan(2)
    expect(new Set(solid.map((c) => c.sound))).toEqual(new Set(['step.bump']))
    expect(new Set(heard(wall('water:10:5'), 3).map((c) => c.sound))).toEqual(new Set(['step.bump.water']))
    expect(heard(null, 3)).toEqual([])
  })
  it("against a held pen's shut gate, the gate rattling on its latch (sound fourteen), and against its fence a wire fence shaking (R213)", () => {
    const gate = heard(wall('gate:3:shut'), 3)
    expect(gate.length).toBeGreaterThan(2)
    expect(new Set(gate.map((c) => c.sound))).toEqual(new Set(['step.bump.gate']))
    expect(new Set(heard(wall('fence:3:0'), 3).map((c) => c.sound))).toEqual(new Set(['step.bump.fence']))
  })
  // R213 (the coordinating session's, 2026-12-21; night-step-41 heard "a scuff against something" for minutes against a
  // ground's fence and took it for nothing): each thing that stops a walk is heard as what it is, in its own words.
  it.each([
    ['groundFence:24:390:420', 'step.bump.fence', 'a wire fence shaking'],
    ['groundFence:24:gate:420:a', 'step.bump.fence', 'a wire fence shaking'],
    ['lab:wall:0', 'step.bump.wall', 'a shoulder against a wall'],
    ['stationBody:12#0', 'step.bump.wall', 'a shoulder against a wall'],
    ['body:post:lamp:3', 'step.bump.post', 'a knock against a post'],
    ['glass:4:0', 'step.bump.glass', 'a palm on glass'],
  ])('against %s, %s: "%s"', (id, sound, words) => {
    expect(new Set(heard(wall(id), 3).map((c) => c.sound))).toEqual(new Set([sound]))
    expect(heardWords(sound)).toBe(words)
  })
  it('as hard as you went at it: a crouch softer than a walk, a sprint harder', () => {
    const at = (stance: 'crouch' | 'walk' | 'sprint') => soundsFor([{ kind: 'blocked', stance, against: 'solid' }] as GameEvent[])[0]!.volume
    expect(at('crouch')).toBeLessThan(at('walk'))
    expect(at('sprint')).toBeGreaterThan(at('walk'))
  })
})
