/**
 * 266, 2026-12-26 (playtest far-7, who hides: "Tipping toward a gallery: each dead at one shot"; day-4, who had one of his own before him and did not shoot: "it may be LIL STAB, I made him"). Measured on 24
 * nights (tools/play/hidden.ts), whoever fires at nothing was bitten half as often again as whoever shoots at all he sees, and had nothing for it. They are his own animals. A pair that has gone by him and
 * away again twice, or been after him and given him up, and has never heard a shot of his, does not come for him any more when it finds him: it walks up to him, looks him in the face, has its nose at him,
 * clicks as they do to each other, and goes; and from then on it lets him be. Unless he runs from it, or fires. Whoever shoots has his night as it was: nothing of this is his.
 */
import type { Actor, PlayerState } from '../../../contract/breach.ts'
import type { Tick } from '../../../contract/ids.ts'
import type { MadeSound, PairMind } from '../../../contract/prowl.ts'
import { KNOWS_HIM as K } from '../../data/prowl.ts'
import * as exact from '../../geom/exactMath.ts'
import { distance, sub } from '../../geom/vec2.ts'
import { yawOf } from './prowlRounds.ts'

type His = NonNullable<PairMind['his']>
const NONE: His = { times: 0 }

/**
 * How often it must have had him by it: twice; but as his gun is known all over the island once it has spoken (learned.ts), so is one who carries it and has let it be. In the second area once does, and from
 * the third on every second pair needs nothing more: he does not know which one it is that comes at him.
 */
export const needs = (m: Pick<PairMind, 'pack'>, night: { readonly area?: number; readonly quiet?: true }): number =>
  night.quiet !== true || night.area === undefined ? K.times : Math.max((m.pack as number) % 2 === 0 ? 1 : 0, K.times + 1 - night.area)

/** Whether it has had him by it often enough, and never heard his gun. */
export const knowsHim = (m: Pick<PairMind, 'his'>, need: number = K.times): boolean => K.on && m.his?.shot !== true && (m.his?.met !== undefined || (m.his?.times ?? 0) >= need)

/** What it does as it is sure of him: it comes to look at him (`greets`), it knows him and goes on (`letsBe`), or it hunts him (null). One he runs from is after him, whoever he is. */
export const takesHim = (m: PairMind, player: Pick<PlayerState, 'stance' | 'jeep'>, need: number = K.times): 'greets' | 'letsBe' | null =>
  !knowsHim(m, need) || player.stance === 'sprint' || player.jeep !== undefined ? null : m.his?.met === undefined ? 'greets' : 'letsBe'

/** What it keeps of him after this tick: `was` before it, `now` as it thinks. `loud`: a shot this tick. */
export function kept(was: PairMind, now: PairMind, pair: readonly Actor[], player: PlayerState, loud: MadeSound | undefined, tick: Tick): PairMind {
  if (!K.on) return now
  const his = now.his ?? NONE, put = (to: His): PairMind => (to === his ? now : { ...now, his: to })
  if (his.shot === true) return now
  if (loud?.kind === 'shot' && pair.some((a) => distance(a.at, loud.at) <= loud.metres)) return put({ times: 0, shot: true })
  if (now.knows === 'ending' && now.ends?.how === 'greets' && his.met === undefined) return put({ times: his.times, met: tick })
  // After him, and it has given him up.
  if (now.knows === 'givingUp' && was.knows !== 'givingUp' && (was.knows === 'searching' || was.knows === 'coming' || (was.knows === 'ending' && was.ends?.how !== 'greets'))) return put({ ...without(his), times: his.times + 1 })
  if (now.knows === 'coming' || now.knows === 'searching') return his.by === true ? put(without(his)) : now
  const near = player.underground !== null || player.inside !== null ? Infinity : Math.min(...pair.map((a) => distance(a.at, player.at)))
  if (his.by !== true) return near <= K.byMetres && now.knows === 'unaware' ? put({ ...his, by: true }) : now
  return near > K.offMetres ? put({ ...without(his), times: his.times + 1 }) : now
}
const without = ({ by: _b, ...rest }: His): His => rest

/**
 * One that knows him and whose way leads through where he stands goes by him: its steps are its own, and it is put aside, square to where it goes, as far as it takes to clear him, each always to the same
 * side. Where he stands on the very place it goes to, it stops before him and looks at him. Any other has noticed him long before it is so near.
 */
export function goesAbout(minds: readonly PairMind[] | undefined, player: PlayerState, before: readonly Actor[], actors: readonly Actor[], tick: Tick): readonly Actor[] {
  if (minds === undefined || player.underground !== null || !minds.some((m) => m.his?.met !== undefined)) return actors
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
