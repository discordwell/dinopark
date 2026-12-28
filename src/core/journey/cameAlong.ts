/**
 * R431: whoever of his hunts on the next ground is who it was on the last. A leg is laid ahead, while he is on the one before (legs.ts), and by what was known then; as he steps into it, it is put right:
 * - who fell since is not there, nor is anybody in its place;
 * - who was on the ground he leaves, and lives, is there once it can be: from where it was as he had last seen or heard of it, to the gate and on to its place, at a run (`Actor.gone`; animals/again.ts has it come);
 * - who is hurt is hurt still, and what it has had of him it has not forgotten.
 * Of those without a name on a range nobody can say which is which: the ones that were nowhere near go first, to the nearest places.
 *
 * On a night from before it (`HadHunters.heads` absent) nothing is changed.
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { HomeOf, HunterMark } from '../../contract/journey.ts'
import type { PackId } from '../../contract/ids.ts'
import { comesInAt } from '../breach/animals/again.ts'
import { laidWith, packOf } from '../breach/animals/spawn.ts'
import { AGAIN } from '../data/prowl.ts'
import { TICK_HZ } from '../data/scale.ts'
import { PASSES } from '../data/stirs.ts'
import { distance } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'
import { NOWHERE } from './byRoad.ts'
import { markOf, sameHome } from './hunters.ts'

const key = (h: HomeOf): string => `${h.area}:${h.home}`
/** Long before this leg: what it bled of an old hurt is dry. */
const LONG_AGO = tickOf(-1e6)

/** One that lives, as the ground he leaves had it: the seconds it has had by now to come after him, less those it needs to the gate; and what it has of him. */
interface Left { readonly ready: number; readonly mark: HunterMark | null }
function leftThere({ level, breach: b }: BreachAct): ReadonlyMap<string, readonly Left[]> {
  const out = new Map<string, Left[]>(), now = b.tick as number
  for (const p of level.packs) {
    const bodies = b.actors.filter((a) => laidWith(a) === p.id).sort((x, y) => x.id - y.id)
    p.who?.forEach((h, i) => {
      const a = bodies[i]
      if (h === null || a === undefined || a.mode === 'dead') return
      // One that lies hurt somewhere lies there till it is over that (R423). `now` 0: nobody has walked that ground (`onToLeg`), and they have had all the time there is.
      const about = b.prowl?.find((m) => m.pack === packOf(a))?.about as number | undefined, lies = a.grazed?.away === undefined ? Infinity : now - (a.grazed.away.back as number), had = about !== undefined ? now - about : now === 0 ? Infinity : now
      // After the last sensor they went out before him, by the gate he takes (R377).
      const back = b.tide !== undefined && a.at.x === NOWHERE.x && a.at.z === NOWHERE.z ? 0 : distance(a.at, b.player.at)
      const ready = Math.min(lies, had) / TICK_HZ - (back * AGAIN.winds) / PASSES.hurryPace
      out.set(key(h), [...(out.get(key(h)) ?? []), { ready, mark: markOf(h, a, b) }])
    })
  }
  return out
}

/** The animals of the next ground and their minds, put right as he steps into it from `last`; nothing on a night from before it. */
export function cameAlong(last: BreachAct, { level, breach: fresh }: BreachAct): Partial<Pick<BreachState, 'actors' | 'prowl'>> {
  const had = last.journey?.hunters
  if (had?.heads === undefined) return {}
  const from = comesInAt(level), left = leftThere(last)
  const here = level.packs.flatMap((p) => { const bodies = fresh.actors.filter((a) => a.pack === p.id); return (p.who ?? []).flatMap((h, i) => { const a = bodies[i]; return h === null || a === undefined ? [] : [{ h, a, pack: p.id, metres: distance(a.at, from) }] }) })
  const fell = new Set<number>(), late = new Map<PackId, number>(), marks = new Map<number, HunterMark>()
  for (const home of new Set(here.map(({ h }) => key(h)))) {
    const of = here.filter(({ h }) => key(h) === home).sort((p, q) => p.metres - q.metres || p.a.id - q.a.id), { h } = of[0]!, range = had.heads.find((r) => sameHome(r, h))
    const lives = Math.max(0, (range?.n ?? 1) - (had.fell.find((f) => sameHome(f, h))?.n ?? 0)), there = [...(left.get(home) ?? [])].sort((p, q) => q.ready - p.ready), elsewhere = Math.max(0, lives - there.length)
    of.forEach(({ a, pack, metres }, k) => {
      if (k >= lives) return void fell.add(a.id)
      const was = there[k - elsewhere], mark = range === undefined ? had.marks?.find((m) => sameHome(m, h)) : was?.mark
      if (mark != null) marks.set(a.id, mark)
      const needs = was === undefined ? 0 : (metres * AGAIN.winds) / PASSES.hurryPace - was.ready
      if (needs > 0) late.set(pack, Math.max(late.get(pack) ?? 0, needs))
    })
  }
  if (fell.size === 0 && late.size === 0 && marks.size === 0) return {}
  const actors = fresh.actors.map((a): Actor => {
    const mark = marks.get(a.id), hurt = mark?.hurt === undefined ? {} : { grazed: { ...mark.hurt, at: LONG_AGO, drops: [] } }, until = a.pack === null ? undefined : late.get(a.pack)
    if (!fell.has(a.id) && until === undefined) return mark === undefined ? a : { ...a, ...hurt }
    const { feet: _f, prowl: _p, ...rest } = a
    return { ...rest, ...hurt, at: NOWHERE, mode: 'dead', gone: fell.has(a.id) ? {} : { until: tickOf(Math.ceil(until! * TICK_HZ)) } }
  })
  const prowl = fresh.prowl?.map((m) => {
    const of = fresh.actors.flatMap((a) => (a.pack === m.pack && !fell.has(a.id) ? [marks.get(a.id)] : [])), his = of.find((x) => x?.his !== undefined)?.his, times = Math.max(0, ...of.map((x) => x?.had ?? 0))
    return { ...m, ...(times === 0 ? {} : { had: times }), ...(his === undefined ? {} : { his: { times: his.times, ...(his.hurt ? { hurt: true as const } : {}), ...(his.met ? { met: LONG_AGO } : {}) } }) }
  })
  return { actors, ...(prowl === undefined ? {} : { prowl }) }
}
