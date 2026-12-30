/** R266: the night has you say what you are there for where it comes up, each thing once, and nothing of it before its time. */
import { describe, expect, it } from 'vitest'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { fromCheckpoint, hold, type Played } from '../scripted/roomBot.ts'
import { oneNight } from '../testing/oneNight.ts'
import { spoken } from '../view/speech.ts'
import { FIRST_TIMES } from '../data/room.ts'
import { stepFirstTimes } from './firstTimes.ts'
import { distance } from '../geom/vec2.ts'
import { youSee } from '../ground/sight.ts'

const start = fromCheckpoint(oneNight('compact'))
const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
const put = (act: BreachAct, at: Vec2, to: Vec2, more: Partial<BreachAct['breach']> = {}): Played => {
  const { feet: _f, fell: _d, ...player } = act.breach.player
  return { act: { ...act, breach: { ...act.breach, ...more, player: { ...player, at: { x: at.x, z: at.z }, yaw: yawTo(at, to), pitch: 0, inside: null, underground: null } } }, events: [], ended: null }
}
const firsts = (p: Played): string[] => p.events.flatMap((e) => (e.kind === 'firstTime' ? [e.what] : []))
const said = (act: BreachAct, events: readonly GameEvent[]): (string | undefined)[] => spoken(act, events, []).filter((c) => c.sound === 'voice.say').map((c) => c.line)

describe('the first time', () => {
  it('a hunter that has not seen you is before you, you are told to get down, once', () => {
    const { level, breach } = start.act
    const calm = new Set(breach.prowl!.filter((m) => m.knows === 'unaware').map((m) => m.pack))
    const at = breach.actors.filter((a) => a.pack !== null && calm.has(a.pack) && a.mode !== 'dead').flatMap((a) =>
      Array.from({ length: 24 }, (_, i) => ({ a, from: { x: a.at.x + 17 * Math.cos((i * Math.PI) / 12), z: a.at.z + 17 * Math.sin((i * Math.PI) / 12) } })))
      .find(({ a, from }) => youSee(level, put(start.act, from, a.at).act.breach.player, a, FIRST_TIMES.low.over))!
    expect(at).toBeDefined()
    const p = hold(put(start.act, at.from, at.a.at), 0.5)
    expect(firsts(p)).toEqual(['low'])
    expect(said(p.act, p.events)).toEqual(['you.low'])
    // Turned away from it first, it is not said.
    const away = { x: 2 * at.from.x - at.a.at.x, z: 2 * at.from.z - at.a.at.z }
    expect(firsts(hold(put(start.act, at.from, away), 0.2))).not.toContain('low')
  })

  it("a pen's hatch is before you, it is named, but only once the night has turned on the rooms", () => {
    const alone = { actors: start.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) }
    const h = start.act.level.rooms!.flatMap((r) => r.pens).find((x) => x.hold === 'out')!
    const night = start.act.breach.mapNight!
    expect(firsts(hold(put(start.act, h.gate.inside, h.gate.inside, alone), 0.3))).toEqual([])
    const told = { ...alone, mapNight: { ...night, lockdown: { tick: start.act.breach.tick, at: 'airfield' as const } } }
    const p = hold(put(start.act, h.gate.inside, h.gate.inside, told), 0.3)
    expect(firsts(p)).toEqual(['hatch'])
    expect(distance(p.act.breach.player.at, h.gate.inside)).toBeLessThan(FIRST_TIMES.hatch.metres)
  })

  // Fresh player one-2, 2026-12-23: "There. The hatch" was said as she looked at the lamp over the bed beside it, and she pressed E at the straw.
  it('it is said of what you look at: not while the lit bed beside the hatch is nearer the middle of your look', () => {
    const night = start.act.breach.mapNight!
    const told = { actors: start.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), mapNight: { ...night, lockdown: { tick: start.act.breach.tick, at: 'airfield' as const } } }
    const pens = start.act.level.rooms!.flatMap((r) => r.pens).filter((h) => h.bed !== undefined && h.fence === 'whole')
    let looked = 0
    for (const h of pens) {
      const bed = h.bed!
      // From before both of them, the hatch in sight.
      const from = h.gate.inside
      if (firsts(hold(put(start.act, from, h.gate.inside, told), 0.1))[0] !== 'hatch') continue
      looked++
      expect(firsts(hold(put(start.act, from, bed, told), 0.1)), `pen ${h.pen}`).not.toContain('hatch')
    }
    expect(looked).toBeGreaterThan(0)
  })

  // R348: of 41 rounds four fresh players fired, 40 went from the hip; only the settings named the button.
  describe('how a gun is held (R348)', () => {
    const { level, breach } = start.act
    const at = breach.actors.filter((a) => a.pack === null && a.mode !== 'dead').flatMap((a) =>
      Array.from({ length: 24 }, (_, i) => ({ a, from: { x: a.at.x + 15 * Math.cos((i * Math.PI) / 12), z: a.at.z + 15 * Math.sin((i * Math.PI) / 12) } })))
      .find(({ a, from }) => youSee(level, put(start.act, from, a.at).act.breach.player, a, 1))!
    const alone = { actors: breach.actors.map((a) => (a.id === at.a.id ? a : { ...a, mode: 'dead' as const })) }
    /** Beside it, `n` rounds, and three seconds after. */
    const fires = (n: number, more: Partial<BreachAct['breach']> = {}): Played => {
      const d = { x: at.a.at.x - at.from.x, z: at.a.at.z - at.from.z }
      let p = put(start.act, at.from, { x: at.from.x + d.x + d.z * 0.3, z: at.from.z + d.z - d.x * 0.3 }, { ...alone, rounds: 6, hurt: undefined, ...more } as Partial<BreachAct['breach']>)
      for (let i = 0; i < n; i++) p = hold(hold(p, 0.1, { fire: true }), 1)
      return hold(p, 3)
    }
    it('after the second round past an animal from the hip a man of his says it, once; one who has raised the gun never hears it', () => {
      expect(firsts(fires(1))).not.toContain('eye')
      const p = fires(4)
      expect(firsts(p).filter((f) => f === 'eye').length).toBe(1)
      expect(said(p.act, p.events)).toContain(`eye.${p.act.breach.withYou[0]}`)
      const own = fires(2, { withYou: [] })
      expect(said(own.act, own.events)).toContain('you.eye')
      const knows = hold(fires(1), 1, { aim: true })
      let q = { ...knows, events: [] as readonly GameEvent[] } as Played
      for (let i = 0; i < 3; i++) q = hold(hold(q, 0.1, { fire: true }), 1)
      expect(firsts(hold(q, 3))).not.toContain('eye')
    })
    it('not while anything hunts him', () => {
      const hunted = breach.prowl!.map((m, i) => (i === 0 ? { ...m, knows: 'coming' as const } : m))
      const p = fires(2)
      const act = { ...p.act, breach: { ...p.act.breach, prowl: hunted, rooms: { ...p.act.breach.rooms!, first: [], hip: { misses: 2, last: p.act.breach.tick } } } }
      const events: GameEvent[] = []
      const later = { ...act.breach, tick: (act.breach.tick + 60) as typeof act.breach.tick }
      stepFirstTimes(level, later, events)
      expect(events).toEqual([])
      stepFirstTimes(level, { ...later, prowl: breach.prowl! }, events)
      expect(events.map((e) => e.kind)).toEqual(['firstTime'])
    })
  })
})
