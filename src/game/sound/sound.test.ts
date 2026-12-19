import { describe, expect, it } from 'vitest'
import type { GameEvent, GameState } from '../../contract/game.ts'
import { advanceGame, newGame } from '../../core/game.ts'
import { seedOf } from '../../core/ids.ts'
import { scriptedInput } from '../../core/scripted/run.ts'
import { soundsFor } from '../../core/view/sounds.ts'
import { FEED } from '../../core/data/sound.ts'
import { BIG_CALL } from '../../core/data/sound.ts'
import { hearCue, nearOf } from './engine.ts'
import { lawGain } from './held.ts'
import { stirredBy } from './scene.ts'
import { placeCue } from './sound.ts'

const at = (x: number, z: number) => ({ x, y: 0, z })

describe('placing a sound for the listener', () => {
  it('pans a sound on the right to the right, and turns with the listener', () => {
    const cue = { sound: 'rifle.shot', at: at(10, 0), volume: 1 } as const
    expect(placeCue(cue, { x: 0, y: 1.7, z: 0, yaw: 0 }).pan).toBeCloseTo(1)
    // Turned left a quarter turn, the listener faces west (-x): east is behind, the pan centred.
    expect(placeCue(cue, { x: 0, y: 1.7, z: 0, yaw: Math.PI / 2 }).pan).toBeCloseTo(0)
  })

  it('quietens a far sound and leaves a sound without a place as it is', () => {
    const listener = { x: 0, y: 1.7, z: 0, yaw: 0 }
    expect(placeCue({ sound: 'animal.roar', at: at(0, -100), volume: 1 }, listener).gain).toBeLessThan(0.2)
    expect(placeCue({ sound: 'ui.card', at: null, volume: 0.5 }, listener)).toEqual({ gain: 0.5, pan: 0 })
  })
})

describe('the warning hiss (R55, R59)', () => {
  // Found by the night's second stranger: the hiss before each death played at a third of the death's
  // loudness (0.056 to 0.097 against 0.2) and read as the night's noise, not a warning.
  it('within reach is at least as loud as your own death', () => {
    const listener = { x: 0, y: 1.7, z: 0, yaw: 0 }
    const events = [{ kind: 'attention', actor: 1, at: { x: 0, z: -20 }, state: 'warning', by: 'sight' }] as unknown as GameEvent[]
    const [hiss] = soundsFor(events)
    const [death] = soundsFor([{ kind: 'hit', hit: { takenBy: 'player' } }] as unknown as GameEvent[])
    expect(hiss!.sound).toBe('animal.hiss')
    expect(death!.sound).toBe('player.die')
    expect(placeCue(hiss!, listener).gain).toBeGreaterThanOrEqual(placeCue(death!, listener).gain)
  })
})

describe('an animal eating heard as you walk (R89, round three)', () => {
  it('falls away faster than a cue: a doubling of the distance is more than 6 dB', () => {
    const law = { nearMetres: FEED.nearMetres, power: FEED.power }
    for (const metres of [10, 20, 40]) expect(20 * Math.log10(lawGain(law, metres) / lawGain(law, metres * 2))).toBeGreaterThan(6.5)
    expect(lawGain(law, FEED.nearMetres / 2)).toBe(1)
  })
})

describe('use answered (R95(d), round three)', () => {
  // Found by proof on the fifth night: a dead refuge, a relay already on and an empty rack all played the
  // barred door, so a save at a dead station read as a door opening and then locked.
  it('answers a dead refuge, a relay already on, an empty rack and the barred door each its own way, none of them a door opening', () => {
    const hearing = { actorAt: () => null, packAt: () => null, armed: true, relayAt: () => ({ x: 3, z: 3 }) }
    const one = (e: object) => soundsFor([e] as unknown as GameEvent[], hearing).map((c) => c.sound)
    const answers = [one({ kind: 'stationDead', station: 40, relay: null }), one({ kind: 'relayAlreadyOn', relay: 0 }), one({ kind: 'rackEmpty', station: 40 }), one({ kind: 'doorBarred' })]
    expect(new Set(answers.map((a) => a.join()))).toHaveProperty('size', 4)
    for (const a of answers.slice(0, 3)) expect(a.some((s) => s.startsWith('door.'))).toBe(false)
  })

  // Regression (stranger W, n758: "rack.empty at the SECURITY booth, nothing on screen"): the empty rack was heard from the
  // station's middle, metres from the locker your hand was at, while the rack that gives is heard at you.
  it('hears an empty rack where a rack that gives is heard, at your hand', () => {
    const at = (e: object) => soundsFor([e] as unknown as GameEvent[], { actorAt: () => null, packAt: () => null, armed: true })[0]!.at
    expect(at({ kind: 'rackEmpty', station: 40 })).toEqual(at({ kind: 'refilled', rounds: 12, taken: 6 }))
  })

  // Sound fourteen (gameplay's rifleFull, R95(d)): a full rifle at a rack is its own answer, at your hand as the rack's
  // others are, and not the general refusal nor the empty rack.
  it('answers a full rifle at a rack with its own sound, at your hand', () => {
    const hearing = { actorAt: () => null, packAt: () => null, armed: true }
    const full = soundsFor([{ kind: 'rifleFull', station: 40 }] as unknown as GameEvent[], hearing)
    expect(full.map((c) => c.sound)).toEqual(['rack.full'])
    expect(full[0]!.at).toEqual(soundsFor([{ kind: 'refilled', rounds: 12, taken: 6 }] as unknown as GameEvent[], hearing)[0]!.at)
  })

  it('turns the lead relay on with the breaker, never the horn or a door (R101), and sounds the horn as a hold begins (R115)', () => {
    const hearing = { actorAt: () => null, packAt: () => null, armed: true, relayAt: () => ({ x: 3, z: 3 }) }
    const lead = soundsFor([{ kind: 'relayOn', relay: 0, horn: false }] as unknown as GameEvent[], hearing)
    expect(lead.map((c) => c.sound)).toEqual(['relay.breaker'])
    expect(lead[0]!.at).toEqual({ x: 3, y: 0, z: 3 })
    const horn = soundsFor([{ kind: 'noise', noise: { kind: 'relay', at: { x: 3, z: 3 }, cells: 3 } }] as unknown as GameEvent[])
    expect(horn.map((c) => c.sound)).toEqual(['job.horn'])
    expect(soundsFor([{ kind: 'noise', noise: { kind: 'shot', at: { x: 3, z: 3 }, cells: 3 } }] as unknown as GameEvent[])).toEqual([])
  })
})

describe('a death and a life spent (round three)', () => {
  const sounds = (e: object, armed = true) => soundsFor([e] as unknown as GameEvent[], { actorAt: () => null, packAt: () => null, armed }).map((c) => c.sound)
  // Found by the two strangers through the test door: a death had no sound that said it was one, and
  // a member who took the blow was heard as a shout like any other.
  it('hears your death, your waking, and a member paying for you, each its own', () => {
    expect(sounds({ kind: 'hit', hit: { takenBy: 'player', died: true } })).toEqual(['player.die'])
    expect(sounds({ kind: 'reloaded', at: 'door', armed: false })).toEqual(['player.wake'])
    expect(sounds({ kind: 'reloaded', at: 'door', armed: true })).toEqual(['player.wake', 'rifle.reload'])
    expect(sounds({ kind: 'containFailed', at: { x: 0, z: 0 } })).toEqual(['contain.failed'])
    // Sound seven (05 rule 3): a man paying for you is his scene, heard on its clock, never his hit alone.
    expect(sounds({ kind: 'hit', hit: { takenBy: 2, died: true } })).toEqual([])
    const scene = soundsFor([{ kind: 'guardSaves', member: 2, by: 0, at: { x: 0, z: -3 }, from: 'right', shotFrom: { x: 8, z: 0 }, clear: { left: 9, right: 9, ahead: 9, behind: 9 }, downInSeconds: 2.2, sceneSeconds: 3.25 }] as unknown as GameEvent[]).map((c) => c.sound)
    expect(scene).toEqual(expect.arrayContaining(['member.rifle', 'member.hit', 'member.die']))
    expect(scene).not.toContain('player.die')
  })

  it('hears the strike as its roar, without a sting nothing on screen explains (proof, the fifth night)', () => {
    expect(sounds({ kind: 'strikeStart', from: { x: 5, z: 5 } })).toEqual(['animal.roar'])
  })
})

describe('the day opening (round three)', () => {
  // Found by proof (2026-12-18 04:56Z): the refusal's buzz played with the chime and the crowd at "Open the
  // park" and at every day's start, because a day begun in a seat records a risk (R39) and the risk was voiced
  // as a refusal.
  it('opens a day with the chime and the crowd and no refusal', () => {
    let state: GameState = newGame(seedOf(1))
    let opened: readonly GameEvent[] | null = null
    for (let i = 0; i < 200_000 && !opened && state.act !== 'breach'; i++) {
      const next = advanceGame(state, scriptedInput(state, 'thrillSeeker'))
      if (!next.ok) throw new Error('refused')
      state = next.state
      if (next.events.some((e) => e.kind === 'dayStarted') && next.events.some((e) => e.kind === 'riskTaken')) opened = next.events
    }
    expect(opened?.map((e) => e.kind)).toContain('riskTaken')
    const sounds = soundsFor(opened!).map((c) => c.sound)
    expect(sounds).toContain('park.chime')
    expect(sounds).not.toContain('ui.refuse')
  }, 60_000)
})

describe("the night's core in sound (round four)", () => {
  const sounds = (e: object) => soundsFor([e] as unknown as GameEvent[], { actorAt: () => ({ x: 1, z: 1 }), packAt: () => null, armed: true }).map((c) => c.sound)

  // Found by stranger J (finding 21): the relay's horn at 2.5 was the loudest sound of the night on the first
  // instant of every hold, the same whether it woke three packs or none, until it meant only "here comes death".
  // Round six: the rules sound it one blast a pack (job.test.ts). Sound eight: a horn that calls nothing is not heard.
  it("sounds a job's horn as one blast a pack called, so a horn that calls nothing is told from one that calls three", () => {
    const horn = soundsFor([{ kind: 'noise', noise: { kind: 'relay', at: { x: 0, z: 0 }, cells: 3 } }] as unknown as GameEvent[])
    expect(horn.map((c) => [c.sound, c.count])).toEqual([['job.horn', 1]])
    const none = soundsFor([{ kind: 'jobPulled', job: 0, at: { x: 0, z: 0 }, packs: 0, done: 1, needed: 3 }] as unknown as GameEvent[])
    expect(none.filter((c) => c.sound === 'job.horn')).toEqual([])
  })

  it('hears a pack roused by a loud act as roused, and one that saw you as found', () => {
    expect(stirredBy({ state: 'warning', by: 'shot' } as never)).toBe('roused')
    expect(stirredBy({ state: 'warning', by: 'sight' } as never)).toBe('found')
  })

  // Found by stranger J (finding 22): station.save sounded at a spot by the H where no station was seen (the
  // barred strongpoint's step saves, R90). Look's round fourteen silenced it; this holds it.
  it('hears no station where none is seen: a save on the barred step is silent, a station still saves aloud', () => {
    const hearing = { actorAt: () => null, packAt: () => null, armed: true, barredStep: 412 } as never
    const save = (at: number) => soundsFor([{ kind: 'saved', at }] as unknown as GameEvent[], hearing).map((c) => c.sound)
    expect(save(412)).toEqual([])
    expect(save(907)).toEqual(['door.open', 'station.save'])
  })

  it("tells the big one 10 s off from 35 s off by at least 10 dB, and its chest goes as it is further", () => {
    const at = (seconds: number) => hearCue({ sound: 'big.call', at: { x: 0, y: 0, z: -seconds * BIG_CALL.metresPerSecond }, volume: 1 }, { x: 0, y: 1.7, z: 0, yaw: 0 })
    expect(20 * Math.log10(at(10).gain / at(35).gain)).toBeGreaterThanOrEqual(10)
    expect(nearOf(at(10).metres)).toBeGreaterThan(nearOf(at(35).metres))
  })

  it('hears your feet by how you go: a crouch too, a man stepping in, rounds counted from a rack, the big one by its own call', () => {
    expect(sounds({ kind: 'footstep', stance: 'crouch' })).toEqual(['step.crouch'])
    expect(sounds({ kind: 'footstep', stance: 'sprint' })).toEqual(['step.sprint'])
    expect(sounds({ kind: 'steppedIn', at: { x: 0, z: 0 } })).toEqual(['member.step'])
    expect(soundsFor([{ kind: 'refilled', rounds: 6, flares: 0, taken: 6 }] as unknown as GameEvent[])).toEqual([{ sound: 'rack.take', at: null, volume: 1, count: 6 }])
    expect(sounds({ kind: 'headlineCall', from: { x: 0, z: 0 } })).toEqual(['big.call'])
  })
})
