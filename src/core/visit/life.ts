/**
 * What lives on a calm night (R444; the coordinating session, 2026-12-28: "a window lit here and there in his hotels, an owl", "his coaster dark and still unless he takes it, then its own lights come on for
 * him alone"): which of his windows somebody is awake behind, the lamps along a track that he rides, and an owl now and then.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { WallSkin } from '../../contract/houses.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LampView, OpeningMoment } from '../../contract/view.ts'
import { placed, planOf } from '../../level/built.ts'
import { onRails } from '../breach/coasters.ts'
import { coastersOf, trainLit } from '../breach/train.ts'
import { WARNING } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { clear, yourEye } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { v3 } from '../view/parkPlan.ts'

/** Of a house's lamps so many of a hundred burn; from so far, metres, to so far each is a point of light, where nothing stands between. */
const WINDOWS = { lit: 34, from: 24, to: 118 } as const
/** The lamps along a track: metres from one to the next and over the rails, how strong, and how fast they come on from the platform outward, metres a second; how far one sees them. */
const TRACK = { every: 9, over: 1.15, power: 1.8, runs: 95, to: 125, /** What is left of the train's own lamps. */ bow: 0.25 } as const
/** An owl calls about every so many seconds, from so far, so high. */
const OWL = { every: 34, luck: 0.7, from: 22, to: 46, high: 9, volume: 0.8 } as const

/** The windows of the houses people sleep in: of so many of a hundred of them somebody has a lamp on behind it; how strong, and metres over the sill. */
const AWAKE = { lit: 16, power: 1.7, over: 0.5 } as const
const SLEPT_IN: ReadonlySet<WallSkin> = new Set(['hotel', 'log'])
const awake = new WeakMap<object, readonly LampView[]>()
function windowsOf(level: BreachLevel): readonly LampView[] {
  const { houses } = level
  if (houses === undefined) return []
  let all = awake.get(houses)
  if (all === undefined) awake.set(houses, (all = houses.houses.flatMap((h) => planOf(h).parts.flatMap((p, i) => {
    if (p.k !== 'wall' || !SLEPT_IN.has(p.skin)) return []
    const long = distance(p.a, p.b), on = { x: (p.b.x - p.a.x) / long, z: (p.b.z - p.a.z) / long }
    return (p.open ?? []).flatMap((o, k): LampView[] => {
      if ((o.fill !== 'glass' && o.fill !== 'broken') || o.from < 0.5 || share(`${level.seed}${h.key}:${i}:${k}`) * 100 >= AWAKE.lit) return []
      const at = placed(h, { x: p.a.x + on.x * o.at, z: p.a.z + on.z * o.at })
      return [{ key: `lamp:visit:window:${h.key}:${i}:${k}`, at: v3(at.x, 0, at.z), lightY: p.from + o.from + AWAKE.over, colour: 0xffd7a0, on: true, light: { power: AWAKE.power, pool: 'ember' } }]
    })
  }))))
  return all
}

/** 0 to 1 by a name. Stirred at the end: names that differ in their last letter alone lay side by side, and all the windows of a wall were lit or none. */
const share = (text: string): number => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

/** His lamps as they burn there: every one on its post, of the houses' some; the red ones of the great night are out; and a coaster is dark till he has pulled its lever. */
export function lampsOfCalm(act: BreachAct, lamps: readonly LampView[]): LampView[] {
  const { level, breach: b } = act, eye = yourEye(level, b.player), tracks = coastersOf(level)
  const far = (l: LampView): LampView => {
    const at = { x: l.at.x, y: l.lightY ?? l.at.y, z: l.at.z }, d = distance(at, eye), { far: _far, ...near } = l
    return d > WINDOWS.from && d < WINDOWS.to && clear(level, eye, at) ? { ...near, far: true, warm: true } : near
  }
  const of = lamps.flatMap((l): LampView[] => {
    if (l.key.startsWith('lamp:built:')) {
      // The lantern outside, over a house's steps, burns whenever it is calm: by it the house draws him over the dark land (the coordinating session, 2026-12-28).
      const on = (l.light?.power ?? 1) > 0 && (l.light?.pool === 'street' || share(`${level.seed}${l.key}`) * 100 < WINDOWS.lit)
      return on ? [far({ ...l, on: true })] : [{ ...l, on: false }]
    }
    if (l.key.startsWith('lamp:own:brake:')) return trainLit(b.coasters![Number(l.key.slice(15))]!, b.tick) ? [l] : []
    // Its own lamp before the bow was made for a dark that this night has not.
    if (l.key.startsWith('lamp:own:train:')) return [l.light === undefined ? l : { ...l, warm: true, light: { ...l.light, power: l.light.power * TRACK.bow } }]
    return [l.on || !l.key.startsWith('lamp:') ? l : { ...l, on: true }]
  })
  const strung = tracks.flatMap((c, i): LampView[] => {
    const n = b.coasters![i]!
    if (!trainLit(n, b.tick)) return []
    // From the lever's coming home on: `since` is that of the bell, and then of the run, by when all of them burn.
    const on = n.phase === 'rings' ? ((b.tick - n.since) / TICK_HZ) * TRACK.runs : Infinity, k = Math.max(4, Math.round(c.long / TRACK.every)), side = (j: number): number => (j % 2 ? 1 : -1)
    return Array.from({ length: k }, (_, j): LampView | null => {
      const m = (j * c.long) / k, p = onRails(c, m), away = Math.min(m, c.long - m)
      if (away > on || distance(p, eye) > TRACK.to) return null
      const at = v3(p.x + p.way.z * 1.3 * side(j), p.y, p.z - p.way.x * 1.3 * side(j)), y = p.y + TRACK.over
      return { key: `lamp:visit:track:${i}:${j}`, at, lightY: y, colour: 0xffd7a0, on: true, light: { power: TRACK.power, pool: 'street' }, ...(distance(p, eye) > WINDOWS.from && clear(level, eye, { x: at.x, y, z: at.z }, 'coaster:') ? { far: true as const, warm: true as const } : {}) }
    }).filter((l) => l !== null)
  })
  return [...of, ...windowsOf(level).map(far), ...strung]
}

/** The owl: out of a tree somewhere about him, never the same one twice running. */
export function owlOf(act: BreachAct): OpeningMoment[] {
  const { level, breach: b } = act, seconds = b.tick / TICK_HZ, k = Math.floor(seconds / OWL.every), lot = (of: string): number => share(`${level.seed}:${k}:${of}`)
  if (k === 0 || lot('calls') > OWL.luck) return []
  const t = seconds - k * OWL.every - lot('when') * (OWL.every - 6)
  if (t < 0 || t >= WARNING.momentWindow) return []
  const way = lot('way') * 2 * Math.PI, off = OWL.from + lot('off') * (OWL.to - OWL.from), at = { x: b.player.at.x + exact.sin(way) * off, z: b.player.at.z + exact.cos(way) * off }
  return [{ key: `visit:owl:${k}`, cue: { sound: 'stir.owl', at: v3(at.x, groundAt(level, at) + OWL.high, at.z), volume: OWL.volume } }]
}
