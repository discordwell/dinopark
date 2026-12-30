/**
 * 266, 2026-12-26 (playtest far-7, who hides: "Tipping toward a gallery: each dead at one shot"; day-4, who had one of his own before him and did not shoot: "it may be LIL STAB, I made him"). Measured on 24
 * nights (tools/play/hidden.ts), whoever fires at nothing was bitten half as often again as whoever shoots at all he sees, and had nothing for it. They are his own animals. A pair that has gone by him and
 * away again twice, or been after him and given him up, and that he has never hurt one within hearing of, does not come for him any more when it finds him: it walks up to him, looks him in the face, has its nose at him,
 * clicks as they do to each other, and goes; and from then on it lets him be. Unless he runs from it, or hurts one. Whoever shoots them has his night as it was: nothing of this is his.
 *
 * R401 (playtest far-9: bitten, it fired at the sky and hit nobody, "BEST MOMENT so far"; until then whoever had heard his gun once never knew him any more): what they know of him is whether he has hurt one of them, and
 * not whether his gun has spoken. A bang that hits nobody is a fright: the pair near by runs (prowl.ts `BANG`) and begins its count again, and may come to know him later the same night. One that hurt an animal is told by
 * its cry and its blood to all who hear it. And a shot that misses one close by is meant for it, and it knows that as well as if it had been hit: it was looked at down a barrel, and the crack went by its head.
 */
import type { BreachLevel } from '../../../contract/level.ts'
import type { Actor, PlayerState } from '../../../contract/breach.ts'
import type { Tick } from '../../../contract/ids.ts'
import type { HandsState } from '../../../contract/ownHands.ts'
import type { MadeSound, PairMind } from '../../../contract/prowl.ts'
import { BANG, KNOWS_HIM as K } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { distance, sub } from '../../geom/vec2.ts'
import { yawOf } from './prowlRounds.ts'
import { underGround } from '../aloft.ts'

type His = NonNullable<PairMind['his']>
const NONE: His = { times: 0 }

/**
 * How often it must have had him by it: twice; but as his gun is known all over the island once it has spoken (learned.ts), so is one who carries it and has let it be. In the second area once does, and from
 * the third on every second pair needs nothing more: he does not know which one it is that comes at him.
 */
export const needs = (m: Pick<PairMind, 'pack'>, night: { readonly area?: number; readonly quiet?: true }): number =>
  night.quiet !== true || night.area === undefined ? K.times : Math.max((m.pack as number) % 2 === 0 ? 1 : 0, K.times + 1 - night.area)

/** Whether it has had him by it often enough, and he has hurt none that it knows of. */
export const knowsHim = (m: Pick<PairMind, 'his'>, need: number = K.times): boolean => K.on && m.his?.hurt !== true && (m.his?.met !== undefined || (m.his?.times ?? 0) >= need)

/** What it does as it is sure of him: it comes to look at him (`greets`), it knows him and goes on (`letsBe`), or it hunts him (null). One he runs from is after him, whoever he is. */
export const takesHim = (m: PairMind, player: Pick<PlayerState, 'stance' | 'jeep'>, need: number = K.times): 'greets' | 'letsBe' | null =>
  !knowsHim(m, need) || player.stance === 'sprint' || player.jeep !== undefined ? null : m.his?.met === undefined ? 'greets' : 'letsBe'

/** How many shots that hit nobody he has fired of late. */
export const bangsNow = (h: Pick<HandsState, 'bangs'> | undefined, tick: Tick): number => (h?.bangs !== undefined && tick - h.bangs.at <= BANG.tires * TICK_HZ ? h.bangs.n : 0)
/** Whether it is off, or back, from a bang. */
export const banged = (m: Pick<PairMind, 'his' | 'ends'>, tick: Tick): boolean => m.ends?.how === 'flees' && m.his?.bang !== undefined && tick - m.his.bang <= 30 * TICK_HZ
/** Whether his shot goes by close to one of them, from where he looks. */
const goesBy = (you: PlayerState, a: Actor): boolean => {
  const d = sub(a.at, you.at), f = { x: -exact.sin(you.yaw), z: -exact.cos(you.yaw) }, along = d.x * f.x + d.z * f.z, M = BANG.misses
  return along > 0 && along <= M.metres && Math.abs(d.x * f.z - d.z * f.x) <= M.by && Math.abs(0.7 + (along * exact.sin(you.pitch)) / Math.max(0.05, exact.cos(you.pitch))) <= M.by + 0.4
}

/** What it keeps of him after this tick: `was` before it, `now` as it thinks. `loud`: a shot this tick; `hits`: it hit an animal. */
export function kept(level: Pick<BreachLevel, 'land'>, was: PairMind, now: PairMind, pair: readonly Actor[], player: PlayerState, loud: MadeSound | undefined, tick: Tick, hits = false, learns = false): PairMind {
  if (!K.on) return now
  const his = now.his ?? NONE, put = (to: His): PairMind => (to === his ? now : { ...now, his: to }), off = loud?.kind !== 'shot' ? Infinity : Math.min(...pair.map((a) => distance(a.at, loud.at)))
  const bang = loud?.kind === 'shot' && now.knows === 'ending' && now.ends?.how === 'flees' && now.ends.since === tick ? { bang: tick } : his.bang === undefined ? {} : { bang: his.bang }
  if (loud?.kind === 'shot' && off <= loud.metres) return put({ times: 0, ...bang, ...(his.hurt === true || hits || pair.some((a) => goesBy(player, a)) ? { hurt: true as const } : {}) })
  if (his.hurt === true) return now
  if (now.knows === 'ending' && now.ends?.how === 'greets' && his.met === undefined) return put({ ...without(his), met: tick })
  // After him, and it has given him up. R431: that is nothing it comes to know him by any more, but by which it learns (prowl.ts `learnt`): with the same few again and again all of them knew him by the second area.
  if (now.knows === 'givingUp' && was.knows !== 'givingUp' && (was.knows === 'searching' || was.knows === 'coming' || (was.knows === 'ending' && was.ends?.how !== 'greets'))) return put({ ...without(his), times: his.times + (learns ? 0 : 1) })
  if (now.knows === 'coming' || now.knows === 'searching') return his.by === true ? put(without(his)) : now
  const near = underGround(level, player) || player.inside !== null ? Infinity : Math.min(...pair.map((a) => distance(a.at, player.at)))
  if (his.by !== true) return near <= K.byMetres && now.knows === 'unaware' ? put({ ...his, by: true }) : now
  return near > K.offMetres ? put({ ...without(his), times: his.times + 1 }) : now
}
const without = ({ by: _b, ...rest }: His): His => rest

/**
 * One that knows him and whose way leads through where he stands goes by him: its steps are its own, and it is put aside, square to where it goes, as far as it takes to clear him, each always to the same
 * side. Where he stands on the very place it goes to, it stops before him and looks at him. Any other has noticed him long before it is so near.
 */
export function goesAbout(level: Pick<BreachLevel, 'land'>, minds: readonly PairMind[] | undefined, player: PlayerState, before: readonly Actor[], actors: readonly Actor[], tick: Tick): readonly Actor[] {
  if (minds === undefined || underGround(level, player) || !minds.some((m) => m.his?.met !== undefined)) return actors
  return actors.map((a, i): Actor => {
    const d = distance(a.at, player.at), was = before[i] ?? a, m = a.pack === null || d >= K.asideMetres ? undefined : minds.find((x) => x.pack === a.pack)
    // All it does on its way up to him is its own.
    if (m?.his?.met === undefined || a.mode !== 'prowl' || (m.knows === 'ending' && m.ends?.how === 'greets')) return a
    // The places of its way that lie where he is it goes to no more, but on to the first beyond.
    const way = a.prowl?.way, k = way?.findIndex((p) => distance(p, player.at) > K.asideMetres) ?? -1, to = k < 0 ? undefined : way![k]!
    if (to === undefined && way !== undefined && way.length > 0) {
      const at = distance(was.at, player.at) >= d ? was.at : a.at, stood = was.prowl?.does === 'looks' ? was.prowl.since : tick
      return { ...a, at, facing: yawOf(at, player.at), prowl: { ...a.prowl!, does: 'looks', since: stood } }
    }
    const far = to === undefined ? 0 : distance(was.at, to), f = to === undefined || far < 0.05 ? { x: -exact.sin(a.facing), z: -exact.cos(a.facing) } : { x: (to.x - was.at.x) / far, z: (to.z - was.at.z) / far }
    const off = sub(a.at, player.at), along = off.x * f.x + off.z * f.z, across = off.z * f.x - off.x * f.z, side = Math.abs(across) > 0.3 ? Math.sign(across) : (a.id as number) % 2 === 0 ? 1 : -1
    // No quicker aside than it could step.
    const need = Math.sqrt(Math.max(0, K.asideMetres * K.asideMetres - along * along)), by = across + Math.max(-K.backsMetres, Math.min(K.backsMetres, side * need - across))
    const at = { x: player.at.x + f.x * along - f.z * by, z: player.at.z + f.z * along + f.x * by }
    return { ...a, at, ...(way === undefined || k <= 0 ? {} : { prowl: { ...a.prowl!, way: way.slice(k) } }) }
  })
}
