/** What a small escape comes to: the bill, the hurt, each animal's fate; and the park as it leaves it. */
import { BILL } from '../data/control.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { defaultName } from '../frontback/actions.ts'
import { draftOf, type FbPark } from '../frontback/park.ts'
import { secondsOf, type CaseKind, type Escape, type Fate } from './state.ts'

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
  readonly animals: readonly { readonly pen: number; readonly name: string; readonly fate: Fate; readonly hurt: boolean }[]
}

export function resultOf(e: Escape): EscapeResult {
  let billM = e.billM + e.guestsHurt * BILL.guestHurt + e.menHurt * BILL.manHurt
  for (const b of e.beasts) {
    if (b.fate === 'dead' || b.fate === 'gone') billM += FB_SPECIES[b.species].priceM * BILL.lost + (b.fate === 'gone' ? BILL.away : 0)
    else if (b.rounds > 0) billM += b.wild.vetM * (b.fate === 'shot' ? 1 : 0.5)
  }
  const first = e.orders.find((o) => o.order.kind === 'send')
  return {
    pen: e.case.pens[0]!, billM: Math.round(billM * 100) / 100, rounds: e.beasts.some((b) => b.rounds > 0) ? 'lethal' : 'stun',
    team: first && first.order.kind === 'send' ? e.units[first.order.unit]!.building : -1,
    hurt: e.guestsHurt, kind: e.case.kind, rain: e.case.rain, seconds: Math.round(secondsOf(e)), menHurt: e.menHurt, sentHome: e.sentHome,
    animals: e.beasts.map((b) => ({ pen: b.pen, name: b.name, fate: b.fate ?? 'home', hurt: b.rounds > 0 && b.fate !== 'dead' })),
  }
}

/** What the bill stands at while it runs, for the screen's corner. */
export const billNow = (e: Escape): number => e.billM + e.guestsHurt * BILL.guestHurt + e.menHurt * BILL.manHurt

/**
 * The park after it, the bill aside (the day takes that off with its own money): every pen that broke stands broken until
 * its keepers mend it, as after the night (04 8.5), and in the place of an animal that is dead or gone stands a new one
 * under a new name.
 */
export function afterEscape(park: FbPark, r: EscapeResult): FbPark {
  const draft = draftOf(park)
  const standing = new Set(park.pens.map((p) => p.id))
  draft.broken = [...new Set([...park.broken, ...r.animals.map((a) => a.pen).filter((id) => standing.has(id))])].sort((a, b) => a - b)
  for (const a of r.animals) {
    if (a.fate !== 'dead' && a.fate !== 'gone') continue
    const i = draft.pens.findIndex((p) => p.id === a.pen)
    if (i < 0) continue
    const { named: _named, coat: _coat, ...pen } = draft.pens[i]!
    // Named after everything that stands, itself included, so the lost one's name does not come back.
    draft.pens[i] = { ...pen, name: defaultName({ ...draft, nextId: draft.nextId + a.pen } as FbPark) }
  }
  return draft
}
