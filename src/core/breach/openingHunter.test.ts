/**
 * R334: the first half minute of the one night, whatever a player does in it. The careful player of four "was caught twice, any move was punished and I learned nothing"
 * (two-1, 007 to 036); another froze by luck (two-2).
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachEvent, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { DOGS, OPENING_HUNT as H } from '../data/opening.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { stepNight } from '../testing/oneNight.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { spoken } from '../view/speech.ts'
import { endingCard } from './ending.ts'
import { atTheDoorAgain } from './hits.ts'
import { withOneNight } from './oneNight.ts'
import { openingPoint, planPoint } from './opening.ts'

const { park, seed } = referencePark('compact')
const cut: BreachAct = withOneNight(nightOf(park, seed as Seed).act as BreachAct)
const { level } = cut
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
/** To the tunnel's mouth, down it, and use held at the door. */
const out = (act: BreachAct, how: Partial<FirstPersonInput>): FirstPersonInput => {
  const b = act.breach, here = planPoint(level, b.player.at)
  if (b.opening?.beat === 'door') return { ...IDLE_INPUT, use: true }
  return { ...IDLE_INPUT, yawDelta: yawTo(b.player.at, here.v > 23 && Math.abs(here.u) > 0.3 ? openingPoint(level, { u: 0, v: 24 }) : level.opening.door) - b.player.yaw, moveZ: 1, ...how }
}

interface Played { readonly act: BreachAct; readonly events: readonly { readonly at: number; readonly e: BreachEvent }[]; readonly nearest: number }
function play(seconds: number, way: (act: BreachAct, t: number) => FirstPersonInput): Played {
  let act = cut, nearest = Infinity
  const events: { at: number; e: BreachEvent }[] = []
  for (let i = 0; i < seconds * TICK_HZ && act.breach.opening !== null; i++) {
    const r = stepNight(act, way(act, i / TICK_HZ))
    act = r.act
    events.push(...r.events.map((e) => ({ at: i / TICK_HZ, e: e as BreachEvent })))
    if (act.breach.opening?.raptor) nearest = Math.min(nearest, distance(act.breach.opening.raptor.at, act.breach.player.at))
  }
  return { act, events, nearest }
}
const does = (p: Played, what: string): number => p.events.filter(({ e }) => e.kind === 'domeHunter' && e.what === what).length
const saves = (p: Played) => p.events.flatMap(({ e }) => (e.kind === 'guardSaves' ? [e] : []))

describe('the raptor in the room sees what moves and goes past what is still', () => {
  test('one who touches nothing has it before his face, and it goes by', () => {
    const p = play(40, () => IDLE_INPUT)
    expect(p.nearest).toBeLessThan(2)
    expect(does(p, 'huh')).toBe(0)
    expect(saves(p)).toEqual([])
  })
  test('one who moves and stops has its head up at him, and it lets him go; each time', () => {
    const p = play(30, (_a, t) => (t > 7 && t % 5 < 0.4 ? { ...IDLE_INPUT, moveZ: -1 } : IDLE_INPUT))
    expect(does(p, 'huh')).toBeGreaterThan(1)
    expect(does(p, 'letsGo')).toBe(does(p, 'huh'))
    expect(saves(p)).toEqual([])
  })
  test('one who goes on moving costs a guard his life, once, and is told why; nobody is caught, whatever he does after', () => {
    const p = play(40, (_a, t) => ({ ...IDLE_INPUT, moveX: t % 2 < 1 ? 1 : -1 }))
    const [save, ...more] = saves(p)
    expect(more).toEqual([])
    expect(p.act.breach.opening!.deaths).toBe(0)
    expect(p.act.breach.dead).toEqual([save!.member])
    const said = p.events.flatMap(({ e }) => spoken(p.act, [e], []).flatMap((c) => c.line ?? []))
    // The man the claw took is asked for by name before that, and the guard called by his.
    expect(said.filter((l) => /^(call|lost|you\.moved)/.test(l)).map((l) => l.split('.').slice(0, 2).join('.'))).toEqual([`call.${level.detail.inRoom}`, `lost.${save!.member}`, 'you.moved'])
  })
  // A fresh player of 2026-12-23 saw both lie dead, then stand and wrestle without a sound for as long as he was in the corridor, and walked through them (new-2, 044 to 081):
  // his scene is held where they meet until he is seen down (FirstPersonView.falls), and nobody said that he had been.
  test('the guard and it go down once, and are not stood up again', () => {
    let act = cut, held = 0, fell = 0
    for (let i = 0; i < 26 * TICK_HZ; i++) {
      act = stepNight(act, { ...IDLE_INPUT, moveX: i % 60 < 30 ? 1 : -1 }).act
      if (act.breach.opening?.fallen === undefined) continue
      fell += 1
      if (breachView(act, []).falls !== undefined) held += 1
    }
    expect(fell).toBeGreaterThan(5 * TICK_HZ)
    expect(held).toBe(0)
  })
  test('who runs shuts the door on it, and who creeps out behind its back; nobody dies for either', () => {
    for (const p of [play(40, (a, t) => (t < 4.8 ? IDLE_INPUT : out(a, { sprint: true }))), play(40, (a, t) => (t < 4.8 ? IDLE_INPUT : out(a, {})))]) {
      expect(p.act.breach.opening).toBeNull()
      expect(p.events.some(({ e }) => e.kind === 'doorSlam')).toBe(true)
      expect(p.act.breach.dead).toEqual([])
    }
  })
  // far-6, 111 to 120: "a raptor frozen in mid air until I guessed E" (R374).
  test('one whose guard has fallen and who holds no key at the door has it shut by his own arm, on the animal', () => {
    const p = play(60, (a, t) => (t < 14 ? { ...IDLE_INPUT, moveX: t % 2 < 1 ? 1 : -1 } : a.breach.opening?.beat === 'door' ? IDLE_INPUT : out(a, {})))
    expect(saves(p)).toHaveLength(1)
    expect(p.events.some(({ e }) => e.kind === 'doorSlam')).toBe(true)
    expect(p.act.breach.opening).toBeNull()
  })
  // far-7, 2026-12-26, 100 to 102: "raptor in the passage never arrives while the door waits half shut: small cheat". At the door the eye is turned back in and the rules' look was not:
  // he was held never to have seen it, and what is not seen does not strike.
  /** Out by the door with it behind him; there E is held as `at` says, by the seconds since he reached it. */
  const pushes = (at: (sinceDoor: number, act: BreachAct) => boolean, from = 4.8, before: (t: number) => FirstPersonInput = () => IDLE_INPUT) => play(60, (a, t) => {
    const o = a.breach.opening
    if (t < from) return before(t)
    return o?.beat === 'door' ? { ...IDLE_INPUT, use: at(o.sinceCut - o.doorAt!, a) } : out(a, { sprint: true })
  })
  const slams = (p: Played) => p.events.find(({ e }) => e.kind === 'doorSlam')
  test('the door left half shut does not hold it off: it comes, and the guard pays for it', () => {
    const p = pushes((s, a) => s < 0.6 && a.breach.opening!.doorShut < 0.4)
    expect(saves(p)).toHaveLength(1)
  })
  test('pushed as it is seen there is always time; pushed after that, the door is late', () => {
    for (const sees of [0, 0.5, 1, 1.5]) {
      const p = pushes((s) => s >= sees)
      expect(slams(p), `${sees} s`).toBeDefined()
      expect(saves(p), `${sees} s`).toEqual([])
      expect(p.act.breach.hurt, `${sees} s`).toBeUndefined()
    }
    // It was on its round in the room as he reached the door, and has the length of the tunnel to run: late is later there.
    expect(saves(pushes((s) => s >= 9))).toHaveLength(1)
  })
  test('nobody to pay for it any more, a door he let go of costs him his arm, once, and it is shut', () => {
    const p = pushes((_s, a) => a.breach.opening!.doorShut < 0.3, 14, (t) => ({ ...IDLE_INPUT, moveX: t % 2 < 1 ? 1 : -1 }))
    expect(saves(p)).toHaveLength(1)
    expect(p.events.filter(({ e }) => e.kind === 'doorBites')).toHaveLength(1)
    expect(slams(p)).toBeDefined()
    expect(p.act.breach.opening).toBeNull()
    expect(p.act.breach.hurt).toBeDefined()
  })
  test('nearer than a fair push, it stands and shows its teeth, and then comes as fast as it can; it never creeps', () => {
    let act = cut, was: Vec2 | null = null, warned = 0
    const paces = new Set<string>()
    for (let i = 0; i < 30 * TICK_HZ && act.breach.opening !== null && act.breach.opening.fallen === undefined; i++) {
      // Caught walking down the passage with it at his heels.
      act = stepNight(act, act.breach.opening.beat === 'door' ? IDLE_INPUT : i / TICK_HZ < 4.8 ? IDLE_INPUT : out(act, {})).act
      const o = act.breach.opening
      if (o?.beat !== 'door' || o.raptor === null || o.fallen !== undefined) { was = null; continue }
      if (was !== null) paces.add((distance(was, o.raptor.at) * TICK_HZ).toFixed(0))
      if (o.raptor.clip === 'warn') warned += 1
      was = o.raptor.at
    }
    expect(warned).toBeGreaterThan(0)
    for (const pace of paces) expect(['0', '5']).toContain(pace)
  })
  test('what has him at the door has been heard to growl first, long enough before to push', () => {
    let act = cut, growl: number | null = null, had: number | null = null
    for (let i = 0; i < 60 * TICK_HZ && act.breach.opening !== null && had === null; i++) {
      const r = stepNight(act, act.breach.opening.beat === 'door' || i / TICK_HZ < 4.8 ? IDLE_INPUT : out(act, { sprint: true }))
      act = r.act
      const o = act.breach.opening
      if (o !== null && growl === null && breachView(act, []).opening?.moments.some((m) => m.cue.sound === 'animal.growl')) growl = i
      if (r.events.some((e) => e.kind === 'guardSaves')) had = i
    }
    expect(growl).not.toBeNull()
    expect((had! - growl!) / TICK_HZ).toBeGreaterThan(1.6)
  })
  test('the guard lost here stays lost when the night begins again', () => {
    const after = play(60, (a, t) => (t < 14 ? { ...IDLE_INPUT, moveX: t % 2 < 1 ? 1 : -1 } : out(a, {})))
    expect(after.act.breach.opening).toBeNull()
    const [gone] = after.act.breach.dead
    // And his name is on the card that ends the night, though he was walked away from.
    expect(endingCard(after.act).fates.find((f) => f.member === gone)).toMatchObject({ fate: 'died', shown: true })
    expect(after.act.breach.withYou).not.toContain(gone)
    const again = atTheDoorAgain(after.act.breach, level)
    expect(again.dead).toEqual([gone])
    expect(again.withYou).not.toContain(gone)
  })
})

// far-11, 2026-12-27, who mends lifts: "the wheel was not turned by me, hand only lay on it; I would have wanted to dog it" (531).
test.each([true, false])('the wheel of the staff door goes round with his hand, to its end before the look is taken from it, E held after it is shut: %s', (held) => {
  let act = cut, shutAt = 0, wound = 0
  const turns: { readonly wheel: number; readonly hand: number | null | undefined; readonly yaw: number }[] = []
  for (let i = 0; i < 40 * TICK_HZ && (act.breach.opening?.dogs ?? 0) < 1; i++) {
    const shut = act.breach.opening?.doorShut === 1
    act = stepNight(act, i < 4.8 * TICK_HZ ? IDLE_INPUT : shut ? { ...IDLE_INPUT, use: held } : out(act, { sprint: true })).act
    const o = act.breach.opening!
    if (o.doorShut === 1 && shutAt === 0) shutAt = i
    if (o.beat !== 'door' && o.beat !== 'outside') continue
    const v = breachView(act, [])
    turns.push({ wheel: v.entities.find((e) => e.key === 'opening:wheel')!.roll! / (2 * Math.PI), hand: v.hands?.reach?.done, yaw: v.camera.yaw })
    wound = (i - shutAt) / TICK_HZ
  }
  expect(wound).toBeCloseTo(held ? DOGS.seconds : DOGS.ownArmSeconds, 1)
  const pulled = turns.filter((t) => t.wheel > 0)
  expect(pulled.at(-1)!.wheel).toBeCloseTo(DOGS.pull + DOGS.turns, 5)
  for (const [i, t] of pulled.entries()) {
    expect(t.wheel).toBeGreaterThanOrEqual(pulled[i - 1]?.wheel ?? 0)
    if (typeof t.hand === 'number') expect(t.hand).toBeCloseTo(t.wheel, 5)
  }
  expect(pulled.filter((t) => typeof t.hand === 'number').length).toBeGreaterThan(pulled.length * 0.9)
  // Till then his face is to it, but for the shake of the slam; and then the look goes off.
  const closed = pulled.filter((t) => t.wheel > DOGS.pull), faces = closed.at(-1)!.yaw, off = (yaw: number): number => Math.abs(Math.atan2(Math.sin(yaw - faces), Math.cos(yaw - faces)))
  for (const t of closed) expect(off(t.yaw)).toBeLessThan(0.1)
  for (let i = 0; i < 3 * TICK_HZ; i++) act = stepNight(act, IDLE_INPUT).act
  expect(off(breachView(act, []).camera.yaw)).toBeGreaterThan(0.5)
})

test('nothing of it goes through the eye: drawn, it keeps off you as it goes round and as it comes', () => {
  let act = cut
  for (let i = 0; i < 16 * TICK_HZ; i++) {
    act = stepNight(act, i > 12 * TICK_HZ ? { ...IDLE_INPUT, moveZ: -1 } : IDLE_INPUT).act
    const v = breachView(act, []), r = v.entities.find((e) => e.key === 'opening:raptor')
    if (r === undefined || act.breach.opening?.thrown !== undefined || act.breach.opening?.fallen !== undefined) continue
    expect(Math.hypot(r.at.x - v.camera.at.x, r.at.z - v.camera.at.z), `${(i / TICK_HZ).toFixed(1)} s`).toBeGreaterThan(H.asideMetres - 0.15)
  }
})
