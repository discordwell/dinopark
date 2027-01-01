/**
 * The zoo's side of the page with a bar (src/game/bar/seam.ts): what stands in the inbox, read from the run each frame, and what lies under each of the six signs.
 * It decides nothing: an answer is the entry the card of today sends, and a sign turns the zoo's own list.
 */
import { seal } from '../../assets/looks/brochure/ui/letters.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { FB_BUILDING, LAND, ROUNDS, SECTIONS, TOWER } from '../../core/data/frontBack.ts'
import { LINE } from '../../core/data/gondola.ts'
import { RUN_ROUNDS } from '../../core/data/running.ts'
import { pathsPaidM } from '../../core/running/rounds.ts'
import { openTo, type FbPark } from '../../core/frontback/park.ts'
import type { Further, Run, RunEvent } from '../../core/running/state.ts'
import { MONTH_TICKS, monthNamed } from '../../core/running/clock.ts'
import { CALL_EVENING } from '../../core/view/eveningView.ts'
import { saleSign, sectionsOpening } from '../../core/view/fbView.ts'
import { AFTER_GOAL } from '../../core/view/lineWords.ts'
import { towerNote } from '../../core/view/towerSays.ts'
import { LETTER, STAMP, nearMissNeeds } from '../../core/view/fbWords.ts'
import { furtherSaid, furtherView } from '../../core/view/furtherWords.ts'
import { PAYS, SEALED, STAMP_UNDER } from '../../core/view/runWords.ts'
import { askView, offerView } from '../../core/view/runView.ts'
import { look, type Sign } from '../bar/look.ts'
import type { Letter, Plain } from '../bar/inbox.ts'
import { count } from '../bar/reads.ts'
import { eveningPage, type TrayPage } from '../bar/seam.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'
import type { PaletteTab, Shelf } from '../builder/shelves.ts'
import { MOVE_NOTE } from '../move/moveWords.ts'
import { SURE, isMuch } from './twice.ts'

/** What a viewing tower needs here, in the letter that brings it: the stamp of the goal before, or where that was missed the next party's own. */
const towerCame = (park: FbPark, met: boolean): string | null => (openTo(park) === TOWER.round && park.record.some((r) => r.met && r.round === TOWER.round - 1) === met ? towerNote(park) : null)
/** The rest of a party's letter: what it wants, how this park makes its tower, and the sections of the Act that open with it. */
function restOf(run: Run, says: string): string {
  const note = towerCame(run.park, false)
  return `${says ? `<p>${esc(says)}</p>` : ''}${note ? `<p>${esc(note)}</p>` : ''}${sectionsOpening(run.park).map((id) => `<p><b>s.${id.slice(1)}</b> ${esc(SECTIONS[id].text)}</p>`).join('')}`
}
/** What stands in the zoo's inbox now: the ask, a letter not opened yet, the question under a stamp, and everybody who waits for a yes or a no. */
export function zooLetters(run: Run): Letter[] {
  const out: Letter[] = [], ask = askView(run), round = run.park.round, further = furtherView(run)
  if (ask) {
    const { from, says } = LETTER[ask.party], grantM = RUN_ROUNDS[round]!.grantM * run.park.grantShare
    out.push({ key: `ask:${round}`, from, says: `${count(ask.ask)} guests a month by the end of ${monthNamed(ask.byDay)}.`, picture: seal(ask.party), whole: restOf(run, says), ...(grantM > 0 ? { pays: PAYS(grantM, pathsPaidM(run.park, round)) } : {}) })
  }
  if (run.stage === 'rounds' && run.sealed) {
    const party = ROUNDS[run.sealed.round]!.partyId
    out.push({ key: `sealed:${run.sealed.round}`, from: LETTER[party].from, says: SEALED.says(Math.ceil((run.sealed.opensAt - run.tick) / MONTH_TICKS), run.endsAt !== null && run.sealed.round >= run.endsAt), picture: seal(party), opens: { what: 'open', then: `ask:${run.sealed.round}` } })
  }
  if (further) {
    const { now, come, has, there } = further, of = run.further!.round, party = ROUNDS[of]!.partyId, from = LETTER[party].from, pays = has ? { pays: has } : {}
    // Too late to take the money instead, a press leads at once to what is missing, while something is; before that the letter has both keys in it.
    out.push(now === null ? { key: `further:${of}`, from, says: `${further.says} ${further.terms}`, picture: seal(party), ...pays, ...(there ? {} : { goes: true }) }
      : { key: `further:${of}`, from, says: further.says, picture: seal(party), ...pays, whole: `<p>${esc(further.terms)}</p>`, answers: [...(come ? [{ what: 'come', says: come }] : there ? [] : [{ what: 'show', says: 'Show me' }]), { what: 'now', says: now }] })
  }
  // They have been, and have not paid yet.
  if (run.further?.shown !== undefined) out.push(beenLetter(run.further, false))
  for (const [o, key] of [[run.offer, 'offer'] as const, ...(run.waiting ?? []).map((w) => [w, 'waits'] as const)]) {
    const v = o && run.stage === 'closing' ? offerView(run, o) : null
    if (!o || !v) continue
    out.push({
      key: `${key}:${o.month}`, from: v.from ?? '', says: v.says, ...(v.species ? { picture: glyph({ tool: 'pen', species: v.species }) ?? '' } : {}), ...(v.costs ? { whole: `<p>${esc(v.costs)}</p>` } : {}),
      answers: [...(v.yes === null ? [] : [{ what: 'yes', says: v.yes, ...(v.guests ? { guests: v.guests } : {}), ...(v.sure ? { sure: v.sure } : {}) }]), { what: 'no', says: v.no }],
    })
  }
  return out
}

/** A stamp, as the letter it is, with what came with the goal. `waits`: he has asked them to come and look first, and the money is not under way: their row has all of it (it had said "paid half a month later" here all the same). */
export function stampLetter(e: Pick<Extract<RunEvent, { kind: 'stamp' }>, 'stamp' | 'round' | 'byDay' | 'demand' | 'paysM'>, park: FbPark, waits = false): Plain {
  const party = ROUNDS[e.round]!.partyId, note = e.stamp === 'met' && e.round === TOWER.round - 1 ? towerCame(park, true) : null
  return { key: `stamp:${e.round}:${e.stamp}`, from: LETTER[party].from, says: waits ? '' : STAMP_UNDER[e.stamp](e.byDay, nearMissNeeds(e.demand), e.paysM), pays: STAMP[e.stamp], mark: party, ...(note ? { text: [{ says: note }] } : {}) }
}
/** What the Ministry has to say, or the advisor, all the cards in their order in one letter; `closing`: what goes along, after the notice. */
export function newsLetter(cards: readonly { readonly id: string; readonly head: string | null; readonly text: string; readonly beside?: string | null }[], closing: string): Plain {
  const told = cards.flatMap((c) => [{ head: c.head, text: c.id === 'clock' ? `${c.text} ${closing}` : c.text }, ...(c.beside ? [{ head: `${MOVE_NOTE.by}:`, text: c.beside }] : [])]), [first] = told
  return { key: `news:${cards.map((c) => c.id).join()}`, from: cards[0]!.id === 'resorts' ? MOVE_NOTE.by : LETTER.ministry.from, says: [first!.head, first!.text].filter(Boolean).join(' '), ...(cards[0]!.id === 'resorts' ? {} : { mark: 'ministry' }), text: told.map((t) => ({ says: t.text, ...(t.head ? { head: t.head } : {}) })) }
}
/** They have been: it stands until they have paid, and lies there as told from then on. */
export function beenLetter(f: Further, paid: boolean): Plain {
  const { from, says, pays, party } = furtherSaid(f, paid)
  return { key: `been:${f.round}`, from, says, pays, mark: party }
}

/** What there is of an evening now: whether one can be called or changed, and what is said of those that are; null: nothing of it. */
export interface Evening { readonly can: boolean; readonly says: string | null }
/** What is under a sign in the zoo. */
/** When a sign with nothing under it yet will have something: by the goal or the animal it comes with. What the evenings wait for tells nothing of the year they come in. */
export function zooWhen(sign: Sign, park: FbPark): string | null {
  switch (sign) {
    case 'land': { const plot = LAND.plots[park.bought]; return !plot ? 'you own all of it' : openTo(park) < plot.round ? AFTER_GOAL(plot.round) : 'none is for sale' }
    case 'animals': return null
    case 'houses': return AFTER_GOAL(Math.min(...(['yard', 'station', 'control', 'shelter'] as const).map((k) => FB_BUILDING[k].round)))
    case 'rides': return AFTER_GOAL(LINE.round)
    case 'garden': return 'with your first animal'
    case 'evenings': return 'after your last goal'
  }
}

export function zooPages(sign: Sign, park: FbPark, shelves: readonly Shelf[], houses: boolean, evening: Evening | null): readonly TrayPage[] {
  const list = (tab: PaletteTab, name: string): TrayPage => ({ id: sign, name, list: tab }), full = (tab: PaletteTab): boolean => shelves.some((s) => s.tab === tab && s.tiles.length > 0)
  switch (sign) {
    case 'land': {
      const s = saleSign(park)
      return s ? [{ id: 'land', name: 'Land', tiles: [{ id: 'land', name: 'Land', price: money(s.priceM), icon: look().signs.land, ...(s.priceM > park.cashM ? { no: unpaid(s.priceM) } : s.refused ? { no: cannot(s.refused) } : {}), ...(isMuch(s.priceM, park.cashM) ? { sure: SURE(money(s.priceM)) } : {}) }] }] : []
    }
    case 'animals': return [list('animals', 'Animals')]
    case 'houses': return houses ? [list('animals', 'Buildings')] : []
    case 'rides': return full('rides') ? [list('rides', 'Rides')] : []
    case 'garden': return full('garden') ? [{ ...list('garden', 'Garden'), article: 'garden' }] : []
    case 'evenings': {
      // One way to call one: which of them is chosen on its card.
      return eveningPage('evening', CALL_EVENING, look().signs.evenings, evening)
    }
  }
}
