/** Unit `shell`. The cards between acts: demo day, the IPO bell (with the bridge card's two gaps), the ending. */
import type { DemoDayAct, EndingAct, EndingCard, IpoAct } from '../../contract/game.ts'
import type { Cause } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import type { CardView } from '../../contract/view.ts'
import { FUNDING } from '../data/economy.ts'
import { SPECIES } from '../data/species.ts'

export function cardView(act: DemoDayAct | IpoAct | EndingAct): CardView {
  switch (act.act) {
    case 'demoDay':
      return demoDayCard(act)
    case 'ipo':
      return ipoCard(act)
    case 'ending':
      return endingCard(act)
  }
}

const money = (m: number): string => (Math.abs(m) >= 1000 ? `$${(m / 1000).toFixed(2)}B` : `$${Math.round(m)}M`)
const points = (n: number): string => n.toFixed(1)

/** r7: the investors score the demo moment's thrill against the gate. */
function demoDayCard({ result }: DemoDayAct): CardView {
  const scored = `The investors scored your demo at ${points(result.demoThrill)} thrill. They needed ${points(result.gate)}.`
  return result.passed
    ? {
        card: 'demoDay',
        title: 'Demo day: funded',
        lines: [scored, `Series A pays ${money(result.seriesAM)}. Build your viewing experience.`],
        passed: true,
        button: 'Start Series A',
      }
    : {
        card: 'demoDay',
        title: 'Demo day: passed over',
        lines: [scored, 'Rebuild the demo pen and show them again.'],
        passed: false,
        button: 'Rebuild the demo',
      }
}

/** r58, r59: the valuation against the gate; on a miss, the board's two largest gaps in dollars. */
function ipoCard({ valuation, report, outcome }: IpoAct): CardView {
  const lines = [
    `Your park is valued at ${money(valuation.totalM)}. The IPO needs ${money(report.targetM)}.`,
    ...valuation.lines.map((line) => `${line.label}: ${line.unit === 'millions' ? money(line.value) : String(line.value)}`),
  ]
  const gaps = report.reached ? [] : report.gaps.map((gap) => `${gap.sentence} (worth ${money(gap.worthM)})`)
  switch (outcome) {
    case 'public':
      return { card: 'ipo', title: 'The IPO: you are public', lines, gaps, outcome, button: 'Ring the bell' }
    case 'bridge':
      return {
        card: 'ipo',
        title: 'The IPO: the board wants more',
        lines: [...lines, `The board offers a ${money(FUNDING.bridgeRoundM)} bridge round, a rebuild and ${FUNDING.bridgeDays} more operating days.`],
        gaps,
        outcome,
        button: 'Take the bridge round',
      }
    case 'sold':
      return {
        card: 'ipo',
        title: 'The IPO: the park is sold',
        lines: [...lines, 'A second miss. The buyer takes the park and you keep no stake. Opening day is still yours to attend.'],
        gaps,
        outcome,
        button: 'Go to opening day',
      }
  }
}

/** r94: the IPO valuation, the share you keep, each member's fate and the cause of each death. */
function endingCard({ card, park }: EndingAct): CardView {
  const lines = [
    card.ending === 'contain' ? 'You drew the headline home and held the gate.' : 'You reached the strongpoint and the helicopter took you out.',
    card.sold ? `The park sold at ${money(card.valuationM)}.` : `The IPO valued the park at ${money(card.valuationM)}.`,
    `The breach took ${minutes(card.breachSeconds)} and you went back to a save ${card.reloads} ${card.reloads === 1 ? 'time' : 'times'}.`,
    ...card.fates.map((f) => `${f.name}: ${f.fate}`),
  ]
  return {
    card: 'ending',
    title: card.ending === 'contain' ? 'Contained' : 'Escaped',
    lines,
    deaths: deathLines(card, park),
    score: card.sold ? `You keep ${card.sharePercent}%: the park was sold.` : `You keep ${card.sharePercent}% of the company.`,
  }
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
