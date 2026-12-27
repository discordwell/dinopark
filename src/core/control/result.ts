/** What a small escape comes to: the bill, the hurt, each animal's fate; and the park as it leaves it. */
import { BILL } from '../data/control.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { defaultName } from '../frontback/actions.ts'
import { remembered } from '../frontback/pieces.ts'
import { cellOf, draftOf, type FbPark } from '../frontback/park.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { secondsOf, type CaseKind, type Escape, type Fate } from './state.ts'

/** A truck or a cart that was sent, and what those in it did (R412). */
export interface Went {
  readonly kind: 'team' | 'keepers'
  /** The building it answers from; `road`: men of another area, who came over the road. */
  readonly building: number
  readonly road?: true
  readonly men: number
  /** How many of them were hurt. */
  readonly down: number
  /** Volleys they fired, and those that hit. */
  readonly fired: number
  readonly hits: number
  /** By their pens: whom their last dart or round settled, and whom they roped, loaded or walked home. */
  readonly took: readonly number[]
  readonly brought: readonly number[]
}

/**
 * The result of an escape. The first five names are the running day's own (its Result): it can take this whole. The run
 * keeps this and not the orders, so a rule changed later never changes a day already played.
 */
export interface EscapeResult {
  /** The pen it began at. */
  readonly pen: number
  readonly billM: number
  /** Lethal when any round was fired. */
  readonly rounds: 'stun' | 'lethal'
  /** The building of the first unit sent, or -1 when none was. */
  readonly team: number
  /** Guests hurt. */
  readonly hurt: number
  readonly kind: CaseKind
  readonly rain: boolean
  readonly seconds: number
  readonly menHurt: number
  readonly sentHome: number
  readonly animals: readonly { readonly pen: number; readonly name: string; readonly fate: Fate; readonly led?: true; readonly hurt: boolean; /** The square people will say it happened on (R349); absent in one written before. */ readonly at?: number }[]
  /** Those who were sent, on wheels (R412); absent in one written before. */
  readonly went?: readonly Went[]
}

export function resultOf(e: Escape): EscapeResult {
  let billM = e.billM + e.guestsHurt * BILL.guestHurt + e.menHurt * BILL.manHurt
  for (const b of e.beasts) {
    // On the island nobody new comes for a lost one, and nobody is paid for (R331).
    if (b.fate === 'dead' || b.fate === 'gone') billM += (e.park.stands ? 0 : FB_SPECIES[b.species].priceM * BILL.lost) + (b.fate === 'gone' ? BILL.away : 0)
    else if (b.rounds > 0) billM += b.wild.vetM * (b.fate === 'shot' ? 1 : 0.5)
  }
  const first = e.orders.find((o) => o.order.kind === 'send')
  return {
    pen: e.case.pens[0]!, billM: Math.round(billM * 100) / 100, rounds: e.beasts.some((b) => b.rounds > 0) ? 'lethal' : 'stun',
    team: first && first.order.kind === 'send' ? e.units[first.order.unit]!.building : -1,
    hurt: e.guestsHurt, kind: e.case.kind, rain: e.case.rain, seconds: Math.round(secondsOf(e)), menHurt: e.menHurt, sentHome: e.sentHome,
    animals: e.beasts.map((b) => ({ pen: b.pen, name: b.name, fate: b.fate ?? 'home', ...(b.led ? { led: true as const } : {}), hurt: b.rounds > 0 && b.fate !== 'dead', at: cellOf(Math.floor(b.mark.x / CELL_WORLD_METRES), Math.floor(b.mark.y / CELL_WORLD_METRES)) })),
    went: e.units.flatMap((u): Went[] => (u.kind === 'helicopter' || !u.used ? [] : [{
      kind: u.kind, building: u.building, ...(u.kind === 'team' && e.case.road ? { road: true as const } : {}), men: u.men, down: u.down, fired: u.fired, hits: u.hits,
      took: e.beasts.filter((b) => b.tookBy === u.id).map((b) => b.pen), brought: e.beasts.filter((b) => b.fetchedBy === u.id).map((b) => b.pen),
    }])),
  }
}

/** What the bill stands at while it runs, for the screen's corner. */
export const billNow = (e: Escape): number => e.billM + e.guestsHurt * BILL.guestHurt + e.menHurt * BILL.manHurt

/** Over with nobody hurt, no round fired and every animal home: its pen is only shut again. */
export const cleanEnd = (r: EscapeResult): boolean => r.hurt === 0 && r.menHurt === 0 && r.rounds === 'stun' && r.animals.every((a) => a.fate === 'home' || a.fate === 'carried')

/**
 * The park after it, the bill aside (the day takes that off with its own money). After a clean end nothing is broken. Else
 * every pen it began at stands broken until its keepers mend it, as after the night (04 8.5), and in the place of an
 * animal that is dead or gone stands a new one under a new name.
 */
export function afterEscape(park: FbPark, r: EscapeResult): FbPark {
  if (cleanEnd(r)) return park
  const draft = draftOf(park)
  const standing = new Set(park.pens.map((p) => p.id))
  draft.broken = [...new Set([...park.broken, ...r.animals.map((a) => a.pen).filter((id) => standing.has(id))])].sort((a, b) => a - b)
  for (const a of r.animals) {
    if (a.fate !== 'dead' && a.fate !== 'gone') continue
    const i = draft.pens.findIndex((p) => p.id === a.pen)
    if (i < 0) continue
    // Its statues, if it has any, stay as it was.
    Object.assign(draft, remembered(draft, a.pen))
    // Nothing of the lost one stays with its pen: on the island the newcomer is somebody too (areas/escapes.ts).
    const { named: _named, coat: _coat, zoo: _zoo, genes: _genes, who: _who, had: _had, carer: _carer, ...pen } = draft.pens[i]!
    // Named after everything that stands, itself included, so the lost one's name does not come back.
    draft.pens[i] = { ...pen, stands: draft.day, name: defaultName({ ...draft, nextId: draft.nextId + a.pen } as FbPark) }
  }
  return draft
}
