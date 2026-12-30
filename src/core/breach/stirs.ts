/**
 * 2026-12-23: the night where nothing hunts near you (STIRS). A player who walks and hears nothing but himself for a minute stops being afraid (four
 * of four said where). So when he has heard and seen nothing for a while something of his own park stirs, a real thing where it stands, heard first: the
 * stall's tune, a flag's rope, a bin, a lamp, an animal he raised, the small ones across his way. None of it is an attack. What makes a noise like a
 * thing worth a look brings a pair to it, which has not seen him: that is his to use, or to wait out. Nothing stirs twice.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { StirKind, StirsState } from '../../contract/stirs.ts'
import { TICK_HZ } from '../data/scale.ts'
import { STIRS } from '../data/stirs.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { HUNTER, openNear, wayBetween } from '../ground/ways.ts'
import { groundAt, spotOf } from '../ground/world.ts'
import { createRng, type Rng } from '../rng.ts'
import { goesToLook } from './animals/prowl.ts'
import { bigOneNear } from './animals/bigOneNight.ts'
import { huntsBySight } from './sight.ts'
import { nothingAtAll } from './silences.ts'
import { underGround } from './aloft.ts'

interface Source { readonly id: string; readonly kind: StirKind; readonly at: Vec2; readonly by?: SpeciesId; readonly lamp?: number }

const known = new WeakMap<BreachLevel, readonly Source[]>()
/** What stands in the park and can stir. */
function standing(level: BreachLevel): readonly Source[] {
  let all = known.get(level)
  if (all === undefined) {
    const kinds = { 'prop.ices': 'stall', 'prop.flags': 'flag', 'prop.bin': 'bin' } as const
    const land = level.land!
    known.set(level, (all = [
      ...land.things.flatMap((t): Source[] => (t.asset in kinds ? [{ id: t.id, kind: kinds[t.asset as keyof typeof kinds], at: t.at }] : [])),
      // And of a clump of leaves in the open, once for all of it.
      ...land.stands.flatMap((s): Source[] => (s.kind === 'tree' || (s.kind === 'thicket' && /^grown:\d+:0$/.test(s.id)) ? [{ id: s.id, kind: 'bough', at: s.at }] : [])),
      ...level.geometry.colliders.flatMap((c): Source[] => (/^fence:\d+:\d+:\d+$/.test(c.id) && c.shape.kind === 'wall' ? [{ id: c.id, kind: 'fence', at: scale(add(c.shape.a, c.shape.b), 0.5) }] : [])),
      ...land.lamps.flatMap((l, i): Source[] => (l.on ? [{ id: `lamp:${i}`, kind: 'lamp', at: l.at, lamp: i }] : [])),
    ]))
  }
  return all
}

const degreesOff = (from: Vec2, yaw: number, to: Vec2): number => {
  const way = forward(yaw)
  const d = sub(to, from)
  return (Math.abs(exact.atan2(way.x * d.z - way.z * d.x, way.x * d.x + way.z * d.z)) * 180) / Math.PI
}

/** A walk the small ones take across in front of you, or null where there is none: from one side of your look to the other, on ground they can run. */
function acrossYou(level: BreachLevel, b: BreachState, dice: Rng): readonly Vec2[] | null {
  const { metres, half } = STIRS.small
  const way = forward(b.player.yaw)
  const side = dice.next() < 0.5 ? 1 : -1
  const mid = add(b.player.at, scale(way, metres))
  const put = (s: number) => openNear(level, 'small', { ...add(mid, scale({ x: -way.z, z: way.x }, s * half)), y: groundAt(level, mid) }, 4)
  const [from, to] = [put(side), put(-side)]
  if (from === null || to === null) return null
  const walk = wayBetween(level, HUNTER('velociraptor'), from, to, 3000)
  return walk === null || !walk.there || walk.metres > 3.2 * half || walk.at.some((p) => distance(p, b.player.at) < metres / 2) ? null : walk.at.map((p) => ({ x: p.x, z: p.z }))
}

/** Whether something that is not you is heard or about this tick. */
function somethingNear(b: BreachState, events: readonly GameEvent[]): boolean {
  if (bigOneNear(b)) return true
  if (events.some((e) => e.kind === 'prowl' || e.kind === 'shot' || e.kind === 'jobPulled' || e.kind === 'firstTime' || e.kind === 'bigOneCalls' || e.kind === 'tell')) return true
  // On its feet, or at its food: one that stands and listens is not heard.
  return b.actors.some((a) => a.mode !== 'dead' && huntsBySight(a.kind) && (a.prowl === undefined || a.prowl.does === 'walks' || a.prowl.does === 'goes' || a.prowl.does === 'runs' || a.prowl.does === 'eats') && distance(a.at, b.player.at) <= STIRS.nearMetres)
}

/** One tick of it, after the animals. Any night but the one, below, in a station or past the crossing, the state is as given but for its clock. */
export function stepStirs(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  if (level.prowl === undefined || level.land === undefined || b.opening !== null || b.phase !== 'crossing') return b
  const tick = b.tick as number
  const was: StirsState = b.stirs ?? { since: b.tick, waits: Math.round(STIRS.firstSeconds * TICK_HZ), count: 0, used: [], last: [] }
  const { on, ...rest } = was
  const over = on !== undefined && tick - (on.since as number) > (on.what === 'lamp' ? STIRS.lampSeconds : 12) * TICK_HZ
  const now: StirsState = over ? rest : was
  if (underGround(level, b.player) || b.player.inside !== null) return { ...b, stirs: { ...now, since: b.tick, waits: Math.round(STIRS.firstSeconds * TICK_HZ) } }
  if (somethingNear(b, events) || nothingAtAll(level, b)) return { ...b, stirs: { ...now, since: b.tick, waits: Math.max(now.waits, Math.round(STIRS.gapSeconds[0] * TICK_HZ)) } }
  if (tick - (now.since as number) < now.waits) return now === b.stirs ? b : { ...b, stirs: now }

  const dice = createRng(level.seed).fork(`stirs:${now.count}`)
  const { at, yaw } = b.player
  const M = STIRS.metres
  const near = (s: Source, of: readonly [number, number]): boolean => {
    const d = distance(s.at, at)
    return d >= of[0] && d <= of[1] && degreesOff(at, yaw, s.at) <= STIRS.aheadDegrees && !now.used.includes(s.id)
  }
  const small = now.used.filter((id) => id.startsWith('small')).length
  const across = small < 4 && !now.last.includes('small') ? acrossYou(level, b, dice) : null
  const found: Source[] = [
    // 605 (playtest far-11, 2026-12-27: "the lamp that dies as I come: three times this sitting, too often"): one lamp in a land.
    ...standing(level).filter((s) => near(s, s.kind === 'lamp' ? M.lamp : M.thing) && (s.kind !== 'lamp' || !now.used.some((id) => id.startsWith('lamp:')))),
    ...b.actors.flatMap((a): Source[] => (a.mode === 'dead' || a.pack !== null || a.penned === 'lies' ? [] : [{ id: `call:${a.id}`, kind: 'call', at: a.at, by: a.kind as SpeciesId }])).filter((s) => near(s, M.call)),
    ...(across === null ? [] : [{ id: `small:${small}`, kind: 'small' as const, at: across[0]! }]),
  ]
  // One of each kind first, then which of them: a walk lined with bins is not a walk of bins.
  const fresh = found.filter((s) => !now.last.includes(s.kind))
  const kinds = [...new Set((fresh.length > 0 ? fresh : found).map((s) => s.kind))]
  const next = (more: Partial<StirsState>): StirsState => ({ ...now, since: b.tick, waits: Math.round((STIRS.gapSeconds[0] + dice.next() * (STIRS.gapSeconds[1] - STIRS.gapSeconds[0])) * TICK_HZ), count: now.count + 1, ...more })
  // Nothing new by: a few steps on there may be. Only after `longestSeconds` does a kind come again.
  if (kinds.length === 0 || (fresh.length === 0 && now.waits < STIRS.longestSeconds * TICK_HZ)) return { ...b, stirs: { ...now, waits: now.waits + 3 * TICK_HZ } }
  const kind = kinds[dice.int(kinds.length)]!
  const s = found.filter((x) => x.kind === kind).sort((x, y) => distance(x.at, at) - distance(y.at, at) || (x.id < y.id ? -1 : 1))[0]!
  events.push({ kind: 'nightStirs', what: kind, at: s.at, ...(s.by === undefined ? {} : { by: s.by }) })
  const state: StirsState = next({
    used: [...now.used, s.id], last: [kind, ...now.last].slice(0, STIRS.apart),
    ...(kind === 'lamp' ? { on: { what: 'lamp' as const, lamp: s.lamp!, since: b.tick } } : {}),
    ...(kind === 'small' ? { on: { what: 'small' as const, since: b.tick, way: across!, count: STIRS.small.count[0] + dice.int(STIRS.small.count[1] - STIRS.small.count[0] + 1) } } : {}),
  })
  const drawn = kind === 'stall' || kind === 'bin' ? goesToLook(level, b, { ...s.at, y: groundAt(level, s.at) }, STIRS.drawsMetres) : null
  return { ...b, stirs: state, ...(drawn === null ? {} : { prowl: drawn }) }
}

/** When a guttering lamp is dark, seconds from its first buzz (the voice's own, STIR_SOUND.lamp). */
const DARK = [[0.5, 0.8], [1.05, 1.4], [2.35, STIRS.lampSeconds]] as const
/** Whether the land's lamp `i` is dark this tick because it gutters. */
export function gutters(b: Pick<BreachState, 'stirs' | 'tick'>, i: number): boolean {
  const on = b.stirs?.on
  if (on?.what !== 'lamp' || on.lamp !== i) return false
  const t = ((b.tick as number) - (on.since as number)) / TICK_HZ
  return DARK.some(([from, to]) => t >= from && t < to)
}

/** Where the small ones are now, each behind the one before; none once they are across. */
export function smallOnes(level: BreachLevel, b: Pick<BreachState, 'stirs' | 'tick'>): readonly { readonly at: { readonly x: number; readonly y: number; readonly z: number }; readonly facing: number; readonly seconds: number }[] {
  const on = b.stirs?.on
  if (on?.what !== 'small') return []
  const seconds = ((b.tick as number) - (on.since as number)) / TICK_HZ
  return Array.from({ length: on.count }, (_, i) => {
    let left = seconds * STIRS.small.pace - i * STIRS.small.gapMetres
    if (left < 0) return null
    for (let k = 1; k < on.way.length; k++) {
      const [a, c] = [on.way[k - 1]!, on.way[k]!]
      const d = distance(a, c)
      if (left <= d && d > 0) {
        const p = add(a, scale(sub(c, a), left / d))
        // Each keeps a little to its own side of the line.
        const by = ((i % 2) * 2 - 1) * 0.35
        const at = { x: p.x + ((c.z - a.z) / d) * by, z: p.z - ((c.x - a.x) / d) * by }
        return { at: { ...at, y: spotOf(level, { at }).y }, facing: exact.atan2(c.x - a.x, c.z - a.z), seconds }
      }
      left -= d
    }
    return null
  }).filter((x) => x !== null)
}
