/** R355: past the town's gate, on a road laid as the night lays it: the dark, the windows, the lamp, the names, and the card's truth. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachEvent, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, EndingAct, GameEvent } from '../../contract/game.ts'
import type { MemberId, Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { callOf, darkFor, doorAt, doorOpenFor, manAt } from '../breach/townRoad.ts'
import { wrapAngle } from '../breach/player.ts'
import { MORNING } from '../data/areas.ts'
import { TICK_HZ } from '../data/scale.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { walksOn } from '../scripted/walksOn.ts'
import { cardView } from '../view/cardView.ts'
import { breachView } from '../view/firstPersonView.ts'
import { startJourney } from './areas.ts'
import { layLeg, onToLeg } from './legs.ts'
import { offLine } from './roadLine.ts'
import { pastGate } from './townEnd.ts'

const isle = playIsle(3, landingZoo(3), 'sensible', 14, { desk: 'good' }).isle
const road = ((): BreachAct => {
  const first = layLeg(isle, startJourney(isle))
  for (let n = 1; n < 12; n += 2) { const act = onToLeg(isle, first, n); if (act.level.road?.town !== undefined) return act }
  throw new Error('no road goes to the town')
})()
const town = road.level.road!.town!

/** Six metres before the open gate, nothing after him; `dead`: these of his men have died for him. */
function atTheGate(dead: readonly MemberId[]): BreachAct {
  const b = road.breach, at = pastGate(town.gate, -6, 0), tick = (60 * TICK_HZ) as Tick
  return { ...road, breach: { ...b, tick, withYou: b.withYou.filter((m) => !dead.includes(m)), dead, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...b.headline, phase: 'away' as const },
    player: { ...b.player, at, feet: groundAt(road.level, at), yaw: town.gate.yaw + Math.PI, pitch: 0, inside: null, underground: null }, mapNight: { ...b.mapNight!, gateFound: tick, gateOpens: (tick - 5 * TICK_HZ) as Tick } } }
}
interface Told { readonly ended: EndingAct; readonly at: Record<string, number[]>; readonly events: readonly GameEvent[]; readonly seconds: number }
/** Walked to the card; seconds since he passed the gate at which each kind of thing came. */
function walked(from: BreachAct, how: (act: BreachAct, t: number) => FirstPersonInput = (a) => walksOn(a) ?? { ...IDLE_INPUT, moveZ: 1 }): Told {
  let act = from
  const at: Record<string, number[]> = {}, events: GameEvent[] = []
  for (let i = 0; i < 150 * TICK_HZ; i++) {
    const t = act.breach.leaving === undefined ? -1 : (act.breach.tick - act.breach.leaving.since) / TICK_HZ
    const r = advanceBreach(act, how(act, t))
    if (!r.ok) throw new Error('refused')
    events.push(...r.events)
    for (const e of r.events as BreachEvent[]) (at[e.kind] ??= []).push(t)
    if (r.state.act === 'ending') return { ended: r.state, at, events, seconds: t }
    if (r.state.act !== 'breach') throw new Error(r.state.act)
    act = r.state
  }
  throw new Error('the night did not end')
}

describe("down from the town's gate (R355)", () => {
  const all = road.breach.withYou

  it('is dark for some seconds, then a window, the lamp, the names of all of them, and the card, about half a minute after the slam for one who walks', () => {
    const w = walked(atTheGate([]))
    expect(w.at.townWindow![0]).toBeGreaterThan(w.at.gateSlams![0]! + 5.5)
    expect(w.at.townLamp![0]).toBeGreaterThan(w.at.townWindow![0]!)
    expect(w.events.flatMap((e) => (e.kind === 'townName' ? [e.member] : []))).toEqual([...all].sort((a, b) => a - b))
    expect(w.seconds - w.at.gateSlams![0]!).toBeGreaterThan(20)
    expect(w.seconds - w.at.gateSlams![0]!).toBeLessThan(40)
    expect(w.ended.card.there).toEqual([...all].sort((a, b) => a - b))
  }, 120_000)

  it('has a silence for one who died, which the card names; with none left nobody is called and a door opens', () => {
    const one = walked(atTheGate([all[1]!]))
    expect(one.events.flatMap((e) => (e.kind === 'townName' && e.lost === true ? [e.member] : []))).toEqual([all[1]])
    expect(one.ended.card.there).not.toContain(all[1])
    const none = walked(atTheGate(all))
    expect(none.at.townName).toBeUndefined()
    expect(none.at.townDoor).toHaveLength(1)
    expect(none.at.townWindow!.length).toBeGreaterThan(3)
    expect(none.ended.card.there).toEqual([])
  }, 120_000)

  it('waits for him: who stands at the shut gate and looks back at it is left to it, and then walks down', () => {
    const w = walked(atTheGate([]), (a, t) => (t >= 1 && t < 2 ? { ...IDLE_INPUT, yawDelta: Math.PI / TICK_HZ } : t >= 2 && t < 40 ? IDLE_INPUT : t >= 40 && t < 41 ? { ...IDLE_INPUT, yawDelta: Math.PI / TICK_HZ } : walksOn(a) ?? { ...IDLE_INPUT, moveZ: 1 }))
    expect(w.at.townWindow![0]).toBeGreaterThan(40)
    expect(w.at.townWindow![0]).toBeLessThan(42)
  }, 120_000)

  // far-8, 2026-12-27: "I walked up to them and it went black ... I had come an hour for these four, and I got four steps and no word more."
  it('he has them for as long as he stands there (R403): whoever was heard says it again to his face, who knocked knocks, one takes his gun; it ends as he goes on between them', () => {
    const from = atTheGate([]), heard = all.slice(1, 3), knocked = all[0]!, night: BreachAct = { ...from, breach: { ...from.breach, men: { since: 0 as Tick, calm: 0 as Tick, heard: [...heard] }, pipe: { at: 0 as Tick, by: knocked, away: true } } }
    let stood = 0, armed: boolean | undefined
    const stays = 70
    const w = walked(night, (a) => {
      const l = a.breach.leaving, on = walksOn(a) ?? { ...IDLE_INPUT, moveZ: 1 }
      if (l?.calls === undefined || distance(a.breach.player.at, pastGate(town.gate, 92.2, -3.2)) > 1.2) return on
      stood++
      if (stood === (stays - 1) * TICK_HZ) armed = a.breach.armed
      return stood < stays * TICK_HZ ? IDLE_INPUT : on
    })
    const owed = w.events.flatMap((e) => (e.kind === 'townOwes' ? [`${e.member} ${e.how}`] : []))
    expect(owed).toEqual([`${Math.max(...all)} lamp`, `${knocked} knocks`, ...heard.map((m) => `${m} says`), `${Math.min(...all)} gun`])
    expect(armed).toBe(false)
    expect(stood / TICK_HZ).toBeGreaterThanOrEqual(stays)
    expect(w.seconds).toBeGreaterThan(w.at.townName!.at(-1)! + stays)
    expect(w.at.townOwes![0]).toBeGreaterThan(w.at.townName!.at(-1)!)
  }, 120_000)

  it('they make room and nobody of them stands in another, nor in the way he goes on by', () => {
    const at = town.among, line = town.way.at.map(([x, z]) => ({ x, z }))
    for (const [i, p] of at.entries()) {
      for (const q of at.slice(i + 1)) expect(distance(p, q)).toBeGreaterThan(1)
      expect(offLine(line, p).d).toBeGreaterThan(0.9)
      expect(offLine(line, p).d).toBeLessThan(3.4)
    }
  })

  // far-9, 2026-12-27 (471): "I walked straight through the first of the four people, or slid past him; he stood before me and then he was behind me. At that moment of all moments."
  it('nobody goes through anybody: one he walks at steps aside or he stops, as they come round him and as they go on', () => {
    let near = Infinity, apart = Infinity, fastest = 0
    const last = new Map<number, { x: number; z: number }>(), to = town.stand.filter((_, m) => all.includes(m as MemberId))
    const looks = (a: BreachAct): void => {
      if (a.breach.leaving?.calls === undefined) return
      const at = a.breach.withYou.map((m) => ({ m, at: manAt(town, a.breach, m).at }))
      for (const [i, x] of at.entries()) {
        near = Math.min(near, distance(x.at, a.breach.player.at))
        for (const y of at.slice(i + 1)) apart = Math.min(apart, distance(x.at, y.at))
        const p = last.get(x.m)
        if (p !== undefined) fastest = Math.max(fastest, distance(p, x.at) * TICK_HZ)
        last.set(x.m, x.at)
      }
    }
    // At each of them in turn, straight, at a run and at a walk; then on.
    for (const sprint of [false, true]) {
      let n = 0
      last.clear()
      walked(atTheGate([]), (a, t) => {
        looks(a)
        const him = a.breach.player, l = a.breach.leaving
        if (l?.calls === undefined || n >= to.length * 2 * TICK_HZ || t > 100) return walksOn(a) ?? { ...IDLE_INPUT, moveZ: 1 }
        const m = a.breach.withYou[Math.floor(n++ / (2 * TICK_HZ))]!, at = manAt(town, a.breach, m).at
        return { ...IDLE_INPUT, moveZ: 1, sprint, yawDelta: wrapAngle(Math.atan2(-(at.x - him.at.x), -(at.z - him.at.z)) - him.yaw) }
      })
    }
    expect(near).toBeGreaterThan(0.6)
    expect(near).toBeLessThan(0.95)
    expect(apart).toBeGreaterThan(0.5)
    expect(fastest).toBeLessThan(3.2)
  }, 120_000)

  // The same (473): "18 s of not knowing, once back the way I had come ... I did not know that this was the thing to do."
  it('everything said, one of them goes ahead at once to the last door, which opens, and looks back at him from it', () => {
    let gone = 0, seen: BreachAct | undefined
    const w = walked(atTheGate([]), (a) => {
      const l = a.breach.leaving, on = walksOn(a) ?? { ...IDLE_INPUT, moveZ: 1 }
      if (l?.calls === undefined || distance(a.breach.player.at, pastGate(town.gate, 92.2, -3.2)) > 1.2) return on
      if (doorOpenFor(a.breach) < 1) { gone++; return IDLE_INPUT }
      seen ??= a
      return on
    }), done = w.at.townOwes!.at(-1)!, opens = w.at.townDoor!
    expect(opens).toHaveLength(1)
    expect(opens[0]! - done).toBeGreaterThan(3)
    expect(opens[0]! - done).toBeLessThan(11)
    const b = seen!.breach, first = b.withYou.map((m) => ({ m, d: distance(manAt(town, b, m).at, doorAt(town)) })).sort((p, q) => p.d - q.d)
    expect(first[0]!.d).toBeLessThan(1.7)
    expect(first[1]!.d).toBeGreaterThan(6)
    const man = breachView(seen!, []).entities.find((e) => e.key === `town:man:${first[0]!.m}`)!, at = manAt(town, b, first[0]!.m).at
    expect(Math.abs(wrapAngle(man.facing - Math.atan2(b.player.at.x - at.x, b.player.at.z - at.z)))).toBeLessThan(0.1)
    expect(gone / TICK_HZ).toBeLessThan(40)
    // Seen on the page, 2026-12-27: whoever walks on through them at once and stops stood before four who stood and looked at him, and no door. It opens to them as well, and one waits by it.
    // Nor do two whose ways cross before him hold each other there, at once or some steps on (2026-12-31).
    for (const [dead, after] of [[[], 0], [[all.at(-1)!], 0.3]] as const) {
      let last: BreachAct | undefined
      const by = walked(atTheGate(dead), (a) => {
        const l = a.breach.leaving, on = walksOn(a) ?? { ...IDLE_INPUT, moveZ: 1 }
        if (l?.on === undefined || (a.breach.tick - l.on) / TICK_HZ < after || doorOpenFor(a.breach) > 3) return on
        last = a
        return IDLE_INPUT
      })
      expect(by.at.townDoor).toHaveLength(1)
      expect(Math.min(...last!.breach.withYou.map((m) => distance(manAt(town, last!.breach, m).at, doorAt(town)))), `${after} s on, ${dead.length} dead`).toBeLessThan(1.7)
    }
  }, 120_000)

  // far-4, 2026-12-24: "The card says Okafor is alive. I had seen him gone in the first seconds ... It also names a Lindqvist. I had never heard of a Lindqvist."
  it('names on the card whom the claw took as dead, and nobody he has not heard of', () => {
    const { detail } = road.level, w = walked(atTheGate([])), card = cardView(w.ended), name = (m: MemberId): string => road.park.detail.find((d) => d.id === m)!.name
    if (card.card !== 'ending') throw new Error(card.card)
    const said = JSON.stringify([card.deaths, card.living])
    expect(detail.inRoom).not.toBeNull()
    expect(card.deaths.join(' ')).toContain(name(detail.inRoom!))
    expect(card.living).not.toContain(name(detail.inRoom!))
    for (const m of [...detail.culled, ...detail.injured]) if (m !== detail.inRoom) expect(said).not.toContain(name(m))
    for (const m of all) expect(card.living).toContain(name(m))
  }, 120_000)

  // far-8, 2026-12-27: "Nobody told me what became of the 26 guests."
  it('says on the card how many guests are safe, and how many are missing: those the morning still has', () => {
    const card = cardView(walked(atTheGate([])).ended), on = Math.round(isle.guests)
    if (card.card !== 'ending') throw new Error(card.card)
    expect(on).toBeGreaterThan(20)
    const missing = Math.round(on * MORNING.guests)
    expect(card.lines).toEqual([`Guests: ${on - missing} safe, ${missing} missing`])
  }, 120_000)

  it('shows nothing of the town before the dark is over, and nothing but his own steps is heard in it', () => {
    let act = atTheGate([])
    const dark = darkFor({})
    let heard: string[] = [], lit = 0
    for (let i = 0; i < 30 * TICK_HZ && (act.breach.leaving === undefined || (act.breach.tick - act.breach.leaving.since) / TICK_HZ < dark - 0.05); i++) {
      const r = advanceBreach(act, walksOn(act) ?? { ...IDLE_INPUT, moveZ: 1 })
      if (!r.ok || r.state.act !== 'breach') throw new Error('over too soon')
      act = r.state
      const t = act.breach.leaving === undefined ? -1 : (act.breach.tick - act.breach.leaving.since) / TICK_HZ, view = breachView(act, r.events)
      if (t < 4) continue
      heard = heard.concat([...view.sounds.map((s) => s.sound), ...view.moments.map((m) => m.cue.sound)].filter((s) => !s.startsWith('step.')))
      lit += view.lamps.filter((l) => /^(way:)?town:/.test(l.key) && l.on).length
    }
    expect(heard).toEqual([])
    expect(lit).toBe(0)
  }, 120_000)

  it('left on the way down, with the windows lit, it goes on there and ends the same', () => {
    let act = atTheGate([])
    const on = (a: BreachAct): BreachAct | EndingAct => { const r = advanceBreach(a, walksOn(a) ?? { ...IDLE_INPUT, moveZ: 1 }); if (!r.ok || (r.state.act !== 'breach' && r.state.act !== 'ending')) throw new Error('refused'); return r.state }
    for (let i = 0; i < 60 * TICK_HZ && (act.breach.leaving?.wakes === undefined || act.breach.tick - act.breach.leaving.wakes < 6 * TICK_HZ); i++) act = on(act) as BreachAct
    const back = openNight(encodeNight(act, 0), layLeg(isle, act.journey!))
    expect(back?.breach.player).toEqual(act.breach.player)
    expect(back?.breach.leaving).toEqual(act.breach.leaving)
    const end = (from: BreachAct): number => { let a: BreachAct | EndingAct = from; for (let i = 0; i < 60 * TICK_HZ; i++) { a = on(a); if (a.act === 'ending') return i } throw new Error('no end') }
    expect(end(back!)).toBe(end(act))
  }, 120_000)

  it('its houses stand clear of the way and of the men, and the call is as long as their names', () => {
    for (const p of town.stand) for (const h of town.houses) expect(distance(p, h.at)).toBeGreaterThan(5)
    const call = callOf(road.level, { withYou: all, dead: [] })
    expect(call.at(-1)!.to).toBeLessThan(12)
  })
})
