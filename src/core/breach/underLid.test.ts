/**
 * R418 (playtest far-10, 2026-12-27, its third lid of the night: "empty pen, nothing happens: a set-up without a pay-off, MINDED"): whoever looks out from under a lid sees one thing worth it, none of them twice in
 * a night, and nothing is put beside what lives there.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { LID_SIGHTS, LIDS, type LidSight } from '../data/lids.ts'
import { TICK_HZ } from '../data/scale.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, stepInto } from '../journey/legs.ts'
import { firstOf, zonesOn, type Isle } from '../areas/state.ts'
import { breachView } from '../view/firstPersonView.ts'
import { crestAt, noseAt } from './underLid.ts'

let isle: Isle, landing: BreachAct
beforeAll(() => { isle = playIsle(3, landingZoo(3), 'sensible', 22, { breeds: 'none', keepers: 'back' }).isle; landing = layLeg(isle, startJourney(isle)) }, 600_000)

/** He stands on the ladder of a hatch with its lid a hand's breadth up, his eyes there since just now, looking `yaw`; nothing that hunts or grazes lives, unless `lives`. */
function under(act: BreachAct, hatch: number, yaw: number, had: readonly LidSight[] = [], lives = false): BreachAct {
  const h = act.level.rooms![0]!.hatches[hatch]!, b = act.breach, tick = 5000 as Tick
  return { ...act, breach: { ...b, opening: null, armed: true, phase: 'crossing', tick, actors: lives ? b.actors : b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at: h.at, yaw, pitch: 0, underground: h.pen, inside: null }, rooms: { ...b.rooms!, peek: { zone: 0, hatch, since: tick }, lids: { had } } } }
}
function waits(from: BreachAct, seconds: number, input: Partial<FirstPersonInput> = {}): BreachAct {
  let act = from
  for (let i = 0; i < seconds * TICK_HZ; i++) { const next = advanceBreach(act, { ...IDLE_INPUT, ...input }); if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach'); act = next.state }
  return act
}
const seen = (act: BreachAct): readonly string[] => { const v = breachView(act, []); return [...v.entities, ...v.lamps].map((e) => e.key).filter((k) => /^(lid:|lamp:lid)/.test(k)) }

describe('under a lid with nothing alive about', () => {
  it('there is something within ten seconds, whichever way he looks from whichever hatch', () => {
    const none: string[] = []
    for (const hatch of landing.level.rooms![0]!.hatches.keys()) for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      let act = under(landing, hatch, yaw), any = false
      for (let s = 0; s < 10 && !any; s += 0.5) { act = waits(act, 0.5); any = seen(act).length > 0 || breachView(act, []).sky !== undefined }
      if (!any) none.push(`${hatch} ${yaw.toFixed(1)}`)
    }
    expect(none).toEqual([])
  }, 240_000)

  it('it is another at each lid, and once he has had them all nothing more; what he has had goes with him into the next leg', () => {
    let act = under(landing, 0, 0)
    const had: LidSight[] = []
    for (let i = 0; i < LID_SIGHTS.length + 1; i++) for (const yaw of [0, 1.6, 3.2, 4.8]) {
      const next = waits(under(act, i % 2, yaw, had), 5), now = next.breach.rooms!.lids!.had
      if (now.length === had.length) continue
      had.push(now.at(-1)!)
      act = next
      break
    }
    expect(new Set(had).size).toBe(had.length)
    expect(had.length).toBeGreaterThanOrEqual(3)
    const on = stepInto({ ...act, journey: landing.journey! }, layLeg(isle, { ...landing.journey!, leg: { kind: 'road', road: { seed: 2, zones: zonesOn(isle), from: 'landing', to: [firstOf(isle, 'stables')!.id], late: 0, bad: [0], hunters: ['velociraptor'], wild: 'triceratops', strays: [] } } }))
    expect(on.journey!.lids).toEqual(had)
  }, 240_000)

  it('where the pen\'s own has broken out lightning stands over it, once in a night, and it calls from where it is; after the last sensor it stands over the gate', () => {
    const room = landing.level.rooms![0]!, h = room.hatches[0]!, gate = Math.atan2(-(h.gate.at.x - h.at.x), -(h.gate.at.z - h.at.z))
    const lay = (silence: 'nobody' | undefined): BreachAct => ({ ...landing, level: { ...landing.level, rooms: [{ ...room, ...(silence === undefined ? {} : { silence }), hatches: room.hatches.map((x, i) => (i === 0 ? { ...x, fence: 'broken' as const } : x)) }] } })
    const looks = (act: BreachAct): { readonly had: readonly LidSight[]; readonly sky: number; readonly heard: ReadonlyMap<string, { readonly x: number; readonly z: number }> } => {
      const heard = new Map<string, { x: number; z: number }>()
      let sky = 0
      for (let i = 0; i < 24; i++) { act = waits(act, 0.25); const v = breachView(act, []); sky = Math.max(sky, v.sky ?? 0); for (const m of v.moments ?? []) if (m.key.startsWith('lid:') && m.cue.at !== null) heard.set(m.cue.sound, m.cue.at) }
      return { had: act.breach.rooms!.lids!.had, sky, heard }
    }
    // Its own, alive and far off, where he cannot see it.
    const torn = under(lay(undefined), 0, gate), own = torn.breach.actors.findIndex((a) => a.pack === null), far = { x: h.at.x + 90, z: h.at.z }
    const first = looks({ ...torn, breach: { ...torn.breach, actors: torn.breach.actors.map((a, i) => (i === own ? { ...a, pen: h.pen, mode: 'rest' as const, at: far } : a)) } })
    expect(first.had).toEqual(['torn'])
    expect(first.sky).toBeGreaterThan(0.5)
    expect([...first.heard.keys()]).toEqual(expect.arrayContaining(['lift.thunder', 'animal.call']))
    expect(first.heard.get('animal.call')!.x).toBeGreaterThan(h.at.x + 20)
    const again = looks(under(lay(undefined), 0, gate, ['torn', 'crest']))
    expect(again.had.filter((x) => x === 'torn')).toHaveLength(1)
    expect(again.sky).toBe(0)
    const last = under(lay('nobody'), 0, gate)
    expect(looks({ ...last, breach: { ...last.breach, rooms: { ...last.breach.rooms!, zones: last.breach.rooms!.zones.map((z) => ({ ...z, thrownAt: 4000 as Tick })) } } }).had).toEqual(['open'])
  }, 240_000)

  // 2026-12-27, its first pictures: the pens lie two metres sunk, the frame put that to each thing twice, and all of them were there under the floor, seen by nobody.
  it('each stands on the ground as it is there', () => {
    const stood = new Set<string>()
    for (const what of LID_SIGHTS) for (const hatch of landing.level.rooms![0]!.hatches.keys()) for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const h = landing.level.rooms![0]!.hatches[hatch]!
      if (stood.has(what) || groundAt(landing.level, h.at) > -1) continue
      const act = waits(under(landing, hatch, yaw, LID_SIGHTS.filter((x) => x !== what)), 5)
      for (const e of breachView(act, []).entities.filter((x) => x.key.startsWith('lid:'))) { stood.add(what); expect(Math.abs(e.at.y - groundAt(landing.level, e.at)), e.key).toBeLessThan(0.12) }
    }
    expect([...stood]).toEqual(expect.arrayContaining(['nose', 'ball', 'warm']))
  }, 240_000)

  it('after the last sensor nothing in it lives', () => {
    const room = landing.level.rooms![0]!, last: BreachAct = { ...landing, level: { ...landing.level, rooms: [{ ...room, silence: 'nobody' }] } }
    for (const hatch of room.hatches.keys()) for (const yaw of [0, 1.6, 3.2, 4.8]) {
      const at = under(last, hatch, yaw), act = waits({ ...at, breach: { ...at.breach, rooms: { ...at.breach.rooms!, zones: at.breach.rooms!.zones.map((z) => ({ ...z, thrownAt: 4000 as Tick })) } } }, 6)
      for (const what of act.breach.rooms!.lids!.had) expect(LIDS.lives).not.toContain(what)
    }
  }, 240_000)
})

it('nothing is put beside what lives there: one that stands before him is what he sees', () => {
  const act = under(landing, 0, 0, [], true), h = act.level.rooms![0]!.hatches[0]!, one = act.breach.actors.find((a) => a.pack === null && a.mode !== 'dead')!
  // On the side of the gate, where nothing hides it.
  const yaw = Math.atan2(-(h.gate.at.x - h.at.x), -(h.gate.at.z - h.at.z)), at = { x: h.at.x - 5 * Math.sin(yaw), z: h.at.z - 5 * Math.cos(yaw) }
  const by = { ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw }, actors: act.breach.actors.map((a) => (a.id === one.id ? { ...a, at, mode: 'rest' as const } : { ...a, mode: 'dead' as const })) } }
  const then = waits(by, 6)
  expect(then.breach.rooms!.lids!.had).toEqual([])
  expect(seen(then)).toEqual([])
})

it('the small one is heard two seconds before it is seen, comes up to the lid and goes; the large one stands till its young one is by it', () => {
  expect(noseAt(LIDS.nose.heard - 0.1)).toBeNull()
  const close = Math.min(...Array.from({ length: 140 }, (_, i) => noseAt(i / 10)?.out ?? 99))
  expect(close).toBeCloseTo(LIDS.nose.close, 1)
  expect(noseAt(LIDS.most)).toBeNull()
  for (const hand of [1, -1] as const) {
    const crest = Array.from({ length: 140 }, (_, i) => crestAt(i / 10, hand)).filter((x) => x !== null), stands = crest.filter((x) => x.stands)
    expect(stands.length).toBeGreaterThan(5)
    expect(stands.at(-1)!.large - stands.at(-1)!.small).toBeLessThan(LIDS.crest.near + 0.8)
    // Right of his look, whichever way they go: left of it is his arm (its picture, 2026-12-27).
    expect(hand * stands[0]!.large).toBeCloseTo(2 * LIDS.crest.half * LIDS.crest.stops, 5)
  }
})
