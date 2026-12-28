/** Unit `shell`. The cards between acts: demo day, the IPO bell (with the bridge card's two gaps), the ending. */
import type { DemoDayAct, EndingAct, EndingCard, IpoAct } from '../../contract/game.ts'
import type { Cause } from '../../contract/level.ts'
import type { FenceTier, ParkState } from '../../contract/park.ts'
import type { MemberId } from '../../contract/ids.ts'
import type { CardView } from '../../contract/view.ts'
import { FUNDING } from '../data/economy.ts'
import { SPECIES } from '../data/species.ts'
import { missWhy } from '../ratings/funding.ts'

/**
 * R335 (two-3, 2026-12-23: "The end card spoke of an IPO of $386M and 'you keep 45%': nobody had told me of an IPO"): a night's card says only how
 * the night ended and who of the detail fell before your eyes, whether or not a morning after follows it.
 */
export function cardView(act: DemoDayAct | IpoAct | EndingAct): CardView {
  switch (act.act) {
    case 'demoDay':
      return demoDayCard(act)
    case 'ipo':
      return ipoCard(act)
    case 'ending':
      return nightCard(act)
  }
}

const money = (m: number): string => (Math.abs(m) >= 1000 ? `$${(m / 1000).toFixed(2)}B` : `$${Math.round(m)}M`)
const points = (n: number): string => n.toFixed(1)

/** r7: the investors score the demo moment's thrill against the gate, in as few words as will do (R35). */
function demoDayCard({ result }: DemoDayAct): CardView {
  const scored = `Thrill ${points(result.demoThrill)}. They needed ${points(result.gate)}.`
  return result.passed
    ? { card: 'demoDay', title: 'Funded', lines: [scored, `Series A: ${money(result.seriesAM)}.`], passed: true, button: 'Start Series A' }
    : { card: 'demoDay', title: 'They passed', lines: [scored, 'Rework the demo and show them again.'], passed: false, button: 'Rebuild the demo' }
}

/** r58, r59: the valuation against the gate; on a miss, the board's two largest gaps in dollars (one click away on the card). */
function ipoCard({ park, risk, valuation, report, outcome }: IpoAct): CardView {
  // R69: a miss says why in the park's own terms.
  const why = report.reached ? null : missWhy(park, risk, report.targetM)
  const lines = [`Valued at ${money(valuation.totalM)}. The IPO needed ${money(report.targetM)}.`, ...(why === null ? [] : [why])]
  const gaps = report.reached ? [] : report.gaps.map((gap) => `${gap.sentence} (worth ${money(gap.worthM)})`)
  switch (outcome) {
    case 'public':
      return { card: 'ipo', title: 'You are public', lines, gaps, outcome, button: 'Ring the bell' }
    case 'bridge':
      return {
        card: 'ipo',
        title: 'The board wants more',
        lines: [...lines, `A ${money(FUNDING.bridgeRoundM)} bridge round and ${FUNDING.bridgeDays} more days.`],
        gaps,
        outcome,
        button: 'Take the bridge round',
      }
    case 'sold':
      return {
        card: 'ipo',
        title: 'The park is sold',
        lines: [...lines, 'A second miss. The buyer takes the park; you keep no stake.'],
        gaps,
        outcome,
        button: 'Go to opening day',
      }
  }
}

// Round nineteen, step 5 (stranger T: "The word 'strongpoint' first appeared on the ending card"; look's 12:45Z
// suggestion): the card names what the player saw, the helicopter's pad, never "strongpoint".
// lane/way, 2026-12-20 (the coordinator's 06:35Z, from the room lane's play): under the map's night the way out is the
// town's gate and no helicopter comes, so the card says so. The words are mine, not the owner's.
const endedLine = (card: EndingCard): string =>
  card.ending === 'contain' ? 'You drew the headline home and held the gate.' : card.out === 'town' ? "You got out through the town's gate." : "You reached the helicopter's pad and it took you out."

/**
 * The builder's (round fifteen): the card of a night the morning after follows. Nothing is sold or kept
 * yet (the bell is still ahead), so it says how the night ended in one line and names the dead; no
 * valuation, share, count of saves or line for each survivor.
 *
 * Look round thirty, step 6 (Addendum 30 (4): "The ending card names men and places never named in the night
 * ('Lindqvist died at the station'; the player knew them as a red cap and a white helmet)"): the card says only what
 * the player saw: each fallen man's face as the night's row drew him, his name beside it (R123), and what took him,
 * as the other card says it; the place he stood is the morning map's to show, where its sign stands on the place
 * (R137's lines stay the morning's).
 */
function nightCard({ card, park }: EndingAct): CardView {
  return { card: 'ending', ending: card.ending, ...(card.out === undefined ? {} : { out: card.out }), ...(card.there === undefined ? {} : { there: card.there }), title: card.ending === 'contain' ? 'Contained' : 'Escaped', lines: [endedLine(card), ...guestsLine(card)], ...deathLines(card, park), ...livingLine(card), score: null }
}

/**
 * 420 (playtest far-8, whose first press of the night was Evacuate: "nobody told me what became of the 26 guests"): how many there were, how many had got out and by what, and how many nobody has found. No more is known
 * that night, and no more is said; the morning has them still on the island (MORNING.guests).
 */
function guestsLine({ guests }: EndingCard): string[] {
  if (guests === undefined) return []
  const { on, out } = guests, left = on - out, were = `${on} ${on === 1 ? 'guest was' : 'guests were'} on the island.`
  if (left === 0) return [`${were} ${on === 1 ? 'He' : 'All of them'} got out by the town road before its gate was shut.`]
  if (out === 0) return [`${were} Nobody has found ${on === 1 ? 'him' : 'them'}.`]
  return [`${were} ${out} got out by the town road before its gate was shut. Nobody has found the other${left === 1 ? '' : ` ${left}`}.`]
}

/** Out by the town's gate he is told of the men who answered him by name on the radio all night, and whom he has known by day since the morning at the keepers' yard (R410): who of them lived. */
function livingLine(card: EndingCard): { living?: string } {
  // Whoever stands in the town and has said his name is alive, whatever the cut's books make of him (far-5: "Reyes, who spoke first, is not on it").
  const names = card.out === 'town' ? card.fates.filter((f) => f.fate === 'survived' || card.there?.includes(f.member) === true).map((f) => f.name) : []
  if (names.length === 0) return {}
  return { living: names.length === 1 ? `${names[0]} is alive.` : `${names.slice(0, -1).join(', ')} and ${names.at(-1)} are alive.` }
}

function deathLines(card: EndingCard, park: ParkState): { deaths: string[]; faces: (MemberId | null)[] } {
  const named = shownDead(card).flatMap((f) => {
    // R446: the man before the tunnel's door. R160: on a night without him the claw's man, taken in your frame in the control room.
    if (f.fate === 'culled') return [{ line: card.outside === undefined ? `${f.name} was taken by the claw.` : `${f.name} was taken by the ${SPECIES[card.outside].name.toLowerCase()} outside the command center.`, member: f.member }]
    const hit = card.hits.find((h) => h.died && h.takenBy === f.member)
    return [{ line: hit ? `${f.name} died: ${causeText(hit.cause, park)}.` : `${f.name} died.`, member: f.member }]
  })
  return { deaths: named.map((n) => n.line), faces: named.map((n) => n.member) }
}

/**
 * R160 (2026-12-19, "a face crosses only for a man who died in the frame"; stranger T's card named two men at places T
 * never stood): the card names only the dead whose fall the night showed (`shown`; a fate without it, from before the
 * rule, is named) and counts no one "out of view": what the cut cost is the morning's to say (NightReport.cut).
 */
function shownDead(card: EndingCard): EndingCard['fates'] {
  return card.fates.filter((f) => (f.fate === 'died' || f.fate === 'culled') && f.shown !== false)
}

const speciesOf = (park: ParkState, pen: number): string => {
  const found = park.pens.find((p) => p.id === pen) ?? park.strays?.find((s) => s.pen === pen) ?? park.roamers?.find((r) => r.pen === pen)
  return found ? SPECIES[found.species].name.toLowerCase() : 'an animal'
}

/** Each grade of fence as a person names it (FENCES: Wire, Electric, Moat and wall). */
const FENCE_NAMED: Readonly<Record<FenceTier, string>> = { 1: 'its wire fence', 2: 'its electric fence', 3: 'its moat and wall' }

/** r87: the cause of a lethal hit, as one clause. */
export function causeText(cause: Cause, park: ParkState): string {
  switch (cause.kind) {
    case 'headline':
      return 'the big one'
    case 'opening':
      return 'a raptor in the command center, going for you'
    case 'fence': {
      const tier = park.pens.find((p) => p.id === cause.pen)?.tier
      // R218's round (2026-12-21, the words check on exposed's night): "over a tier 1 fence" named the builder's grade; the
      // night names the fence itself.
      return `a ${speciesOf(park, cause.pen)} loose over ${tier === undefined ? 'its fence' : FENCE_NAMED[tier]}`
    }
    case 'stun':
      return `a ${speciesOf(park, cause.pen)} stunned on day ${cause.day}`
    case 'feeding':
      return cause.site === 'lab' ? 'compys from the lab hatchery' : cause.site === 'crowd' ? 'compys drawn by the IPO crowd' : 'compys feeding where guests were hurt'
    case 'scatter':
      return 'a pair of hunters loose in the park'
    // Gameplay, round fifteen (2026-12-19), for exhaustiveness: a raptor of the park's own ground (06 rule 2); look may reword.
    case 'ground':
      return `a raptor from ${park.grounds?.find((g) => g.id === cause.ground)?.name ?? 'its ground'}`
  }
}
