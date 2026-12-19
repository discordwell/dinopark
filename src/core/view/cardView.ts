/** Unit `shell`. The cards between acts: demo day, the IPO bell (with the bridge card's two gaps), the ending. */
import type { DemoDayAct, EndingAct, EndingCard, IpoAct } from '../../contract/game.ts'
import type { Cause } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import type { MemberId } from '../../contract/ids.ts'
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

/**
 * r94: the IPO valuation, the share you keep and the cause of each death. Look round seventeen (05 section 6, "The
 * ending card keeps its title (1 word), valuation (5 to 7), share (6) and each lost man's name and what took him
 * (R123). Its 'you went back to a save N times' and the fates of the living are deleted."): no line of how the night
 * ended, of how long it took or how often it began again, and no line for a man who lived.
 */
function endingCard({ card, park }: EndingAct): CardView {
  const lines = [card.sold ? `The park sold at ${money(card.valuationM)}.` : `The IPO valued the park at ${money(card.valuationM)}.`]
  return {
    card: 'ending',
    ending: card.ending,
    title: card.ending === 'contain' ? 'Contained' : 'Escaped',
    lines,
    ...deathLines(card, park),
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
  const unseen = unseenDead(card)
  const named = lost.filter((line) => !unseen.some((name) => line.startsWith(`${name} `)))
  const counted = unseenLine(lost.length - named.length)
  const faces = [...named.map((line) => card.fates.find((f) => line.startsWith(`${f.name} `))?.member ?? null), ...counted.map(() => null)]
  return { card: 'ending', ending: card.ending, title: card.ending === 'contain' ? 'Contained' : 'Escaped', lines: [endedLine(card)], deaths: [...named, ...counted], faces, score: null }
}

function deathLines(card: EndingCard, park: ParkState): { deaths: string[]; faces: (MemberId | null)[] } {
  const unseen = unseenDead(card)
  const named = card.fates.flatMap((f) => {
    if (unseen.includes(f.name)) return []
    if (f.fate === 'culled') return [{ line: `${f.name} died in the cull.`, member: f.member }]
    if (f.fate !== 'died') return []
    const hit = card.hits.find((h) => h.died && h.takenBy === f.member)
    return [{ line: hit ? `${f.name} died: ${causeText(hit.cause, park)}.` : `${f.name} died.`, member: f.member }]
  })
  const counted = unseenLine(unseen.length)
  return { deaths: [...named.map((n) => n.line), ...counted], faces: [...named.map((n) => n.member), ...counted.map(() => null)] }
}

/**
 * Look round twenty-two (gameplay's Addendum 21 (g); local-5: "Okafor and Marsh 'died at the control room'. I saw nothing
 * of this."): the card names only the dead whose fall the night showed (`shown`; a fate without it, as before the rule,
 * is named) and counts the rest in one line.
 */
function unseenDead(card: EndingCard): string[] {
  return card.fates.filter((f) => (f.fate === 'died' || f.fate === 'culled') && f.shown === false).map((f) => f.name)
}

const unseenLine = (n: number): string[] => (n === 0 ? [] : [n === 1 ? 'One more died out of view.' : `${n} more died out of view.`])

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
    // Gameplay, round fifteen (2026-12-19), for exhaustiveness: a raptor of the park's own ground (06 rule 2); look may reword.
    case 'ground':
      return `a raptor from ${park.grounds?.find((g) => g.id === cause.ground)?.name ?? 'its ground'}`
  }
}
