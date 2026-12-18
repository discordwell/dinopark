/** Unit `shell`. The cards between acts: demo day, the IPO bell (with the bridge card's two gaps), the ending. */
import type { DemoDayAct, EndingAct, EndingCard, IpoAct } from '../../contract/game.ts'
import type { Cause } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import type { CardView } from '../../contract/view.ts'
import { FUNDING } from '../data/economy.ts'
import { SPECIES } from '../data/species.ts'
import { missWhy } from '../ratings/funding.ts'

/**
 * `morning`: a morning after follows this night (the shell's ScreenUi.morning), and its card says only how the
 * night ended, with `lost`, the morning's line for each of the dead as its map says them (R137).
 */
export function cardView(act: DemoDayAct | IpoAct | EndingAct, morning = false, lost: readonly string[] = []): CardView {
  switch (act.act) {
    case 'demoDay':
      return demoDayCard(act)
    case 'ipo':
      return ipoCard(act)
    case 'ending':
      return morning ? nightCard(act, lost) : endingCard(act)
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

/** r94: the IPO valuation, the share you keep, each member's fate and the cause of each death. */
function endingCard({ card, park }: EndingAct): CardView {
  const lines = [
    endedLine(card),
    card.sold ? `The park sold at ${money(card.valuationM)}.` : `The IPO valued the park at ${money(card.valuationM)}.`,
    // Gameplay's 21:00Z (05 steps 3 and 4): there are no saves; `card.reloads` counts the nights lost and begun again at the door.
    card.reloads === 0
      ? `The breach took ${minutes(card.breachSeconds)}, in one night.`
      : `The breach took ${minutes(card.breachSeconds)}, and the night began again ${card.reloads} ${card.reloads === 1 ? 'time' : 'times'}.`,
    // The living here; the dead once each, with their cause, under the deaths (round four: every member was listed twice).
    ...card.fates.filter((f) => f.fate === 'survived' || f.fate === 'injured').map((f) => `${f.name}: ${f.fate}`),
  ]
  return {
    card: 'ending',
    ending: card.ending,
    title: card.ending === 'contain' ? 'Contained' : 'Escaped',
    lines,
    deaths: deathLines(card, park),
    score: card.sold ? `You keep ${card.sharePercent}%: the park was sold.` : `You keep ${card.sharePercent}% of the company.`,
  }
}

const endedLine = (card: EndingCard): string =>
  card.ending === 'contain' ? 'You drew the headline home and held the gate.' : 'You reached the strongpoint and the helicopter took you out.'

/**
 * The builder's (round fifteen): the card of a night the morning after follows. Nothing is sold or kept
 * yet (the bell is still ahead), so it says how the night ended in one line and names the dead; no
 * valuation, share, count of saves or line for each survivor.
 */
function nightCard({ card }: EndingAct, lost: readonly string[]): CardView {
  // R137: the dead in the morning's words, where each stood, as the map's sign for them says it ("the cull" was
  // the notes' word: stranger L "do not know what the cull is", and never found the two it named on the map).
  return { card: 'ending', ending: card.ending, title: card.ending === 'contain' ? 'Contained' : 'Escaped', lines: [endedLine(card)], deaths: lost, score: null }
}

const minutes = (seconds: number): string => {
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

function deathLines(card: EndingCard, park: ParkState): string[] {
  return card.fates.flatMap((f) => {
    if (f.fate === 'culled') return [`${f.name} died in the cull.`]
    if (f.fate !== 'died') return []
    const hit = card.hits.find((h) => h.died && h.takenBy === f.member)
    return [hit ? `${f.name} died: ${causeText(hit.cause, park)}.` : `${f.name} died.`]
  })
}

const speciesOf = (park: ParkState, pen: number): string => {
  const found = park.pens.find((p) => p.id === pen)
  return found ? SPECIES[found.species].name.toLowerCase() : 'an animal'
}

/** r87: the cause of a lethal hit, as one clause. */
export function causeText(cause: Cause, park: ParkState): string {
  switch (cause.kind) {
    case 'headline':
      return 'the headline'
    case 'fence': {
      const tier = park.pens.find((p) => p.id === cause.pen)?.tier
      return `a ${speciesOf(park, cause.pen)} loose over a ${tier === undefined ? '' : `tier ${tier} `}fence`
    }
    case 'stun':
      return `a ${speciesOf(park, cause.pen)} stunned on day ${cause.day}`
    case 'feeding':
      return cause.site === 'lab' ? 'compys from the lab hatchery' : cause.site === 'crowd' ? 'compys drawn by the IPO crowd' : 'compys feeding where guests were hurt'
    case 'scatter':
      return 'a hunting pack drawn by your risk'
  }
}
