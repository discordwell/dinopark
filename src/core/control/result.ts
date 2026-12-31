/** What a small break comes to: the bill, the dead, each animal's fate; and the park as it leaves it. */
import type { SpeciesId } from '../../contract/park.ts'
import { BILL } from '../data/control.ts'
import { MANEATER, type Cause } from '../data/breaks.ts'
import { emptied } from '../frontback/left.ts'
import { remembered } from '../frontback/pieces.ts'
import { cellOf, draftOf, type FbPark } from '../frontback/park.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { secondsOf, type Beast, type CaseKind, type Death, type Escape, type Fate } from './state.ts'

/** A truck or a cart that went, and what those in it did (R412). */
export interface Went {
  readonly kind: 'team' | 'keepers'
  /** The building it answers from; `road`: men of another area, who came over the road. */
  readonly building: number
  readonly road?: true
  readonly men: number
  /** How many of them were hurt. */
  readonly down: number
  /** Volleys they fired: all of them went home. */
  readonly fired: number
  /** By their pens: whom their last dart or round settled, and whom they brought or walked home. */
  readonly took: readonly number[]
  readonly brought: readonly number[]
}

/** The result of a break. The run keeps this and not the orders, so a rule changed later never changes a day already played. */
export interface EscapeResult {
  /** The pen it began at. */
  readonly pen: number
  readonly billM: number
  /** Lethal when any round was fired. */
  readonly rounds: 'stun' | 'lethal'
  /** The building of the first team sent, or -1 when none was. */
  readonly team: number
  /** Guests it killed. (Until 2026-12-27 nobody died of a small break, and this was how many were hurt.) */
  readonly killed: number
  /** Each of them, and whose fault it was (R450); absent in one written before. */
  readonly deaths?: readonly Death[]
  readonly kind: CaseKind
  readonly rain: boolean
  readonly seconds: number
  readonly menHurt: number
  readonly animals: readonly { readonly pen: number; readonly name: string; readonly fate: Fate; readonly led?: true; readonly hurt: boolean; /** Guests it killed; and that it was put down for it, having killed in another break before (R451): its fate is then that it is dead. */ readonly killed?: number; readonly putDown?: true; /** The square people will say it happened on (R349); absent in one written before. */ readonly at?: number; /** Why it got out; absent in one written before 2026-12-31, as is its kind. */ readonly why?: Cause; readonly species?: SpeciesId }[]
  /** Those who went, on wheels (R412); absent in one written before. */
  readonly went?: readonly Went[]
}

/** The last escape as it ended, for its closing card to be opened again: on which ground, the zoo or an area by its name, and in which month. */
export interface Ended { readonly on: string; readonly when: string; readonly result: EscapeResult; /** What it brought of guests, ended well (running/weight.ts `toldAfter`). */ readonly told?: { readonly share: number; readonly months: number } | undefined }

/** The owner, 2026-12-27: "If it kills a guest in two separate escapes, you're forced to put it down." However the second ended; one that died of a live round, or got away, needs none. */
const putDown = (b: Beast): boolean => b.had > 0 && b.before.breaks + 1 >= MANEATER.putDownAfter && b.fate !== 'dead' && b.fate !== 'gone'

export function resultOf(e: Escape): EscapeResult {
  let billM = e.billM + e.menHurt * BILL.manHurt
  for (const b of e.beasts) {
    if (b.fate === 'dead' || b.fate === 'gone') billM += b.fate === 'gone' ? BILL.away : 0
    else if (b.rounds > 0) billM += b.wild.vetM
  }
  const first = e.orders.find((o) => o.order.kind === 'send')
  return {
    pen: e.case.pens[0]!, billM: Math.round(billM * 100) / 100, rounds: e.beasts.some((b) => b.rounds > 0) ? 'lethal' : 'stun',
    team: first && first.order.kind === 'send' ? e.units[first.order.unit]!.building : -1,
    killed: e.killed, ...(e.deaths.length ? { deaths: e.deaths } : {}), kind: e.case.kind, rain: e.case.rain, seconds: Math.round(secondsOf(e)), menHurt: e.menHurt,
    animals: e.beasts.map((b, i) => ({ pen: b.pen, name: b.name, fate: putDown(b) ? 'dead' as const : b.fate ?? 'home', ...(putDown(b) ? { putDown: true as const } : {}), ...(b.had ? { killed: b.had } : {}), ...(b.led ? { led: true as const } : {}), hurt: b.rounds > 0 && b.fate !== 'dead', at: cellOf(Math.floor(b.mark.x / CELL_WORLD_METRES), Math.floor(b.mark.y / CELL_WORLD_METRES)), species: b.species, ...(e.case.whys?.[i] ? { why: e.case.whys[i] } : {}) })),
    went: e.units.flatMap((u): Went[] => (!u.used ? [] : [{
      kind: u.kind, building: u.building, ...(u.kind === 'team' && u.comesAt > 0 ? { road: true as const } : {}), men: u.men, down: u.down, fired: u.fired,
      took: e.beasts.filter((b) => b.tookBy === u.id).map((b) => b.pen), brought: e.beasts.filter((b) => b.fetchedBy === u.id).map((b) => b.pen),
    }])),
  }
}

/** Over with nobody hurt, no round fired and every animal home: its pen is only shut again. */
export const cleanEnd = (r: EscapeResult): boolean => r.killed === 0 && r.menHurt === 0 && r.rounds === 'stun' && r.animals.every((a) => a.fate === 'home' || a.fate === 'carried')

/**
 * The park after it, the bill aside (the day takes that off with its own money). After a clean end nothing is broken. Else
 * every pen it began at stands broken until its keepers mend it, as after the night (04 8.5). The pen of one that is dead or gone stands
 * empty: whoever wants another there buys one (the owner, 2026-12-27: "save you having to replace it"; on the island since R331). And
 * whoever killed carries it from then on.
 */
export function afterEscape(park: FbPark, r: EscapeResult): FbPark {
  if (cleanEnd(r)) return park
  const draft = draftOf(park), lost = new Set(r.animals.filter((a) => a.fate === 'dead' || a.fate === 'gone').map((a) => a.pen)), left = park.pens.filter((p) => lost.has(p.id))
  // Its statues, if it has any, stay as it was.
  for (const { id } of left) Object.assign(draft, remembered(draft, id))
  draft.pens = draft.pens.filter((p) => !lost.has(p.id)).map((p) => { const n = r.animals.find((a) => a.pen === p.id)?.killed; return n ? { ...p, killed: { people: (p.killed?.people ?? 0) + n, breaks: (p.killed?.breaks ?? 0) + 1 } } : p })
  draft.grounds = [...draft.grounds.filter((g) => !lost.has(g.id)), ...left.map((p) => emptied(p, park.day))]
  draft.attention = Object.fromEntries(Object.entries(draft.attention).filter(([id]) => !lost.has(Number(id))))
  draft.broken = [...new Set([...park.broken, ...r.animals.map((a) => a.pen)])].filter((id) => draft.pens.some((p) => p.id === id)).sort((a, b) => a - b)
  return draft
}
