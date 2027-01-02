/**
 * What the page says of a thing that loses money (core/areas/whyLoses.ts): the largest reason, and what helps with what it brings a month; under the pointer on its row of the money's table, and on its
 * card, where a press does it. What helps is looked for while the page draws, a few thousandths of a second a frame.
 */
import { LOTS, PLANES } from '../../core/data/areas.ts'
import { withBrought } from '../../core/areas/brought.ts'
import { bringsOf, losesMoney, type Holding } from '../../core/areas/eachBrings.ts'
import { readIsle, type AreaReading } from '../../core/areas/reading.ts'
import { idleLookouts } from '../../core/areas/net.ts'
import { lent } from '../../core/areas/site.ts'
import { areaName, areaOf, inWords, type Isle } from '../../core/areas/state.ts'
import type { Spared } from '../../core/areas/faults.ts'
import { moveHelps } from '../../core/areas/moveHelps.ts'
import { helpsWith, hurtBy, lostBy, type Helps, type Loses } from '../../core/areas/whyLoses.ts'
import { fedSays } from '../../core/view/fedSays.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { worksSays, type AnimalView } from '../../core/view/runView.ts'
import { CARD_WORDS } from '../../core/view/runWords.ts'
import { money } from '../builder/panels.ts'
import { ANIMAL_NOTE, ANIMAL_PLURAL, HURTS, LOOSE_SAYS, LOSES, ROOMS_EMPTY, SAY, THING } from './areasWords.ts'
import { BABIES_HIDE, NOT_BREEDING, whoIs } from './broodWords.ts'
import { WHY_FEW } from '../../core/view/whyWords.ts'
import { STATION_SAYS, seenBy } from './stationSays.ts'

export const LOSES_SAYS = {
  kind: (from: string): string => `Takes guests from ${from}: same kind`,
  danger: (rating: number): string => `Frightens guests: safety ${rating}/10`,
  few: 'Too few animals',
  idle: (n: number): string => `${n} ${n === 1 ? 'lookout' : 'lookouts'} without guests`,
} as const

const NAMED = (isle: Isle, { area, kind, id }: Holding): string => { const a = areaOf(isle, area)!; return kind === 'net' ? 'the pteranodons' : a.site.pens.find((p) => p.id === id)?.name ?? THING(a, id) }
/** Whom one that hunts keeps from laying, or that the babies hide from it. */
function nestsSay(a: AreaReading, id: number): string {
  const { pairs, parents } = a.brood!, seen = pairs.filter((p) => p.why === 'hunter').flatMap((p) => p.pens).find((q) => parents.find((o) => o.pen === q)?.hunter === id)
  return seen === undefined ? BABIES_HIDE : NOT_BREEDING(whoIs(a, id), whoIs(a, seen))
}
/** The reason in words; null for what has none that anybody could do something about. */
function reasonSays(isle: Isle, t: Holding, l: Loses | null): string | null {
  const r = readIsle(isle), a = r.areas.find((x) => x.area.id === t.area)!, row = a.pens.find((p) => p.pen === t.id)
  if (t.kind === 'station') return ((seen) => (seen.length ? WHY_FEW.works(seen) : STATION_SAYS.safety(a.rating).replace(/\.$/, '')))(seenBy(isle, a, t.id))
  switch (l?.why) {
    case 'kind': return LOSES_SAYS.kind(NAMED(isle, l.whom!))
    case 'danger': return LOSES_SAYS.danger(a.rating)
    case 'nests': return nestsSay(a, t.id)
    case 'trail': return SAY.crosses(Math.max(1, Math.round(l.guests)))
    case 'hungry': return fedSays({ park: lent(a.area) }, a.site.pens.find((p) => p.pen.id === t.id)!, false).text.replace(/\.$/, '')
    case 'road': return ANIMAL_NOTE.walk(1 - a.road)
    case 'far': return ANIMAL_NOTE.walk(1 - row!.walk)
    case 'loud': return ANIMAL_NOTE.loud(row!.loud!)
    case 'works': return worksSays(withBrought(isle, lent(a.area)), t.id, 0, false).text.replace(/\.$/, '')
    case 'beds': return SAY.noRooms
    case 'seats': return SAY.noSeats
    case 'rooms': return ROOMS_EMPTY(r.heldBy, Math.round(r.wanted), r.rooms)
    case 'path': return LOOSE_SAYS.seen(0, false)
    case 'idle': return LOSES_SAYS.idle(idleLookouts(a.sky!).length)
    case 'bare': case 'few': return LOSES_SAYS.few
    default: return null
  }
}
/** What is paid for a sale stands in it, for a press on the line sells. */
const helpSays = (isle: Isle, t: Holding, h: Helps): string => {
  const name = t.kind === 'pen' ? NAMED(isle, t) : h.act.do === 'sellFlyer' ? 'pteranodon' : t.kind === 'net' ? 'lookout' : ''
  const lot = h.act.do === 'lot' ? h.act.kind : null
  return (h.how === 'fence' ? CARD_WORDS.fence : h.how === 'planes' ? SAY.planes : lot ? `${LOTS.find((l) => l.kind === lot)!.heads} ${ANIMAL_PLURAL[lot] ?? animalName(lot).toLowerCase()} ${money(h.priceM)}` : h.how === 'sell' && t.kind === 'range' ? `${SAY.openUp}${h.priceM < 0 ? ` +${money(-h.priceM)}` : ''}` : h.how === 'sell' ? `${`${SAY.herd.sell} ${name}`.trim()} +${money(-h.priceM)}` : `${SAY.moves(name)}${h.to === t.area ? '' : ` to ${inWords(areaName(isle, h.to!))}`}`) + LOSES(h.netM) + (h.how === 'sell' ? ((x) => (x ? `, ${HURTS(x.name, x.share)}` : ''))(hurtBy(isle, t)) : '')
}

/** The longest that can come of it, by its words: to another zone, or sold with whom that hurts. */
function mostSays(isle: Isle, t: Holding, why: string | null): string {
  const far = t.kind !== 'pen' ? [] : isle.areas.map((a): Helps => ({ how: 'move', to: a.id, act: { do: 'planes' }, netM: 88.8, priceM: 0 })), lots = t.kind !== 'range' ? [] : LOTS.map(({ kind }): Helps => ({ how: 'lot', act: { do: 'lot', area: t.area, range: t.id, kind }, netM: 88.8, priceM: 88.8 })), all = [...far, ...lots, { how: 'sell', act: { do: 'planes' }, netM: 88.8, priceM: -88.8 } satisfies Helps].map((h) => helpSays(isle, t, h))
  return [...(why ? [why] : []), all.reduce((p, q) => (q.length > p.length ? q : p))].join('. ')
}
export interface LosesNow {
  /** The largest reason; null for none that is known. */
  readonly why: Loses['why'] | null
  readonly says: string
  /** What helps; null while it is looked for, and where nothing does. */
  readonly helps: Helps | null
  /** It helps in another zone than its own. */
  readonly away: boolean
  /** All that could help has been looked at: till then its card says why alone, with nothing to press, for what a press on it does would be another a moment later; and keeps room for the rest. */
  readonly known: boolean
  /** The longest that `says` may be once that is known. */
  readonly most: string
}
/** Its animal's card with it: on the line for what holds it back, and a press on that is a press on the button that helps. What feeds it stands over that line already, and what hides the staff areas on it. */
export function withLoses(v: AnimalView | null, l: LosesNow | null): AnimalView | null {
  // Where nothing helps, its card has nothing of it: no trouble is named without the way out.
  if (!v || !l || v.broken || (l.known && !l.helps && l.why !== 'beds' && l.why !== 'seats') || l.why === 'hungry' || (l.why === 'works' && (v.held.hides || v.held.digs))) return v
  // Every one that names a way out does it at a press: "Sell Nell: +$0.3M a month" and "Not enough hotel rooms" had none (2026-12-31).
  const does = !l.known ? { room: `${l.most}.` } : l.helps ? { does: l.helps.how === 'move' ? (l.away ? 'crate' as const : 'move' as const) : l.helps.how as Exclude<Helps['how'], 'move' | 'lot'> } : l.why === 'beds' ? { does: 'rooms' as const } : l.why === 'seats' ? { does: 'planes' as const } : {}
  return { ...v, lacks: v.held, held: { icon: l.why === 'works' ? 'eye' : l.why === 'far' || l.why === 'road' || l.why === 'loud' ? 'far' : l.why === 'kind' ? 'same' : null, text: l.says && `${l.says}.`, ...does } }
}
export interface LosesSeek {
  /** What is said of a thing that loses money; null of one that does not, and where nothing is known. Looks on for what helps, as long as `work` allows. */
  of(isle: Isle, t: Holding): LosesNow | null
  /** A new frame: so many milliseconds for all who ask. */
  frame(): void
}
/** Milliseconds of a frame it may take. */
const MS = 5
/** Whether a move would spare an animal that (core/areas/moveHelps.ts), looked for while the page draws; null till that is known. */
export function createMoveSeek(now: () => number = () => performance.now()): (isle: Isle, area: Holding['area'], pen: number, spares: Spared) => boolean | null {
  let of: Isle['areas'] | null = null
  /** Each that was asked goes on where it was: with one search for all, two asked in turn began each other anew, and neither was ever known. */
  const known = new Map<string, boolean>(), seeks = new Map<string, ReturnType<typeof moveHelps>>()
  return (isle, area, pen, spares) => {
    if (of !== isle.areas) { of = isle.areas; known.clear(); seeks.clear() }
    const k = `${area}|${pen}|${spares}`
    if (!known.has(k)) {
      const steps = seeks.get(k) ?? moveHelps(isle, area, pen, spares)
      seeks.set(k, steps)
      for (const end = now() + MS; now() < end; ) { const s = steps.next(); if (s.done) { known.set(k, s.value); seeks.delete(k); break } }
    }
    return known.get(k) ?? null
  }
}
interface Known { readonly why: Loses | null; steps: ReturnType<typeof helpsWith> | null; helps: Helps | null }
export function createLosesSeek(now: () => number = () => performance.now()): LosesSeek {
  let of: Pick<Isle, 'areas' | 'planes' | 'town'> | null = null, known = new Map<string, Known>(), left = MS
  return {
    frame() { left = MS },
    of(isle, t) {
      const b = bringsOf(isle, t)
      if (!b || !losesMoney(b)) return null
      if (of?.areas !== isle.areas || of.planes !== isle.planes || of.town !== isle.town) { of = isle; known = new Map() }
      const key = `${t.area}|${t.kind}|${t.id}`
      let k = known.get(key)
      if (!k) known.set(key, (k = { why: lostBy(isle, t)[0] ?? null, steps: helpsWith(isle, t), helps: null }))
      while (k.steps && left > 0) {
        const from = now(), s = k.steps.next()
        if (s.done) { k.steps = null; k.helps = s.value }
        left -= now() - from
      }
      const why = reasonSays(isle, t, k.why), helps = k.helps
      // There are none larger than his: a press on it would lead nowhere.
      const none = k.why?.why === 'seats' && !PLANES.bigger[isle.planes]
      return why === null && !helps && k.steps === null ? null : { why: none ? null : k.why?.why ?? null, says: [...(why ? [why] : []), ...(helps ? [helpSays(isle, t, helps)] : [])].join('. '), helps, away: helps?.to !== undefined && helps.to !== t.area, known: k.steps === null, most: k.steps ? mostSays(isle, t, why) : '' }
    },
  }
}
