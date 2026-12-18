/**
 * Unit `park-screens`. R93 and R94 as marks before words: a pen's chance of getting out this week as a
 * ring filled that far and its breakout's cost; what the part in hand risks beside what it adds; each
 * move of the value with its cause in a word; Series B as a moment with its money.
 */
import type { ConsoleView, GhostView, PenPlan } from '../../contract/view.ts'
import { esc, money, moneyDelta } from './panels.ts'

const pct = (share: number) => `${Math.round(share * 100)}%`

/** A small ring filled as far as `chance` (0 to 1), red: how likely an animal is to get out. */
export function chanceRing(chance: number): string {
  const deg = Math.round(Math.max(0, Math.min(1, chance)) * 360)
  return `<i class="dp-ring" style="background:conic-gradient(var(--alert,#ed4034) ${deg}deg, rgba(0,0,0,.12) 0)"></i>`
}

/** The pen card's danger: its ring, its chance and what one breakout costs; nothing once the week is over. */
export function escapeMark(pen: PenPlan): string {
  if (pen.weekChance <= 0) return ''
  const cost = ` <small class="bad">-${money(pen.breakoutCostM)}</small>`
  return `<span class="dp-esc" title="Its chance of getting out this week, and what one breakout costs">${chanceRing(pen.weekChance)}<b>${pct(pen.weekChance)}</b>${cost}</span>`
}

/** What the part in hand risks, beside what it adds: the week's breakout cost it adds (or takes off) and its pen's chance after it. */
export function riskNote(risk: GhostView['risk']): string {
  if (!risk || Math.abs(risk.weekCostM) < 0.05) return ''
  // Each figure keeps its word and its ring on one line when the tip wraps (round eight: "Risk" ended a line, its sum began the next).
  const ring = risk.chance === null ? '' : ` <span class="dp-nw">${chanceRing(risk.chance)}${pct(risk.chance)}</span>`
  // Risk taken off (a station, a seat) says so: 'Risk +$4.3M' read as more risk (round eight).
  return `<span class="dp-nw ${risk.weekCostM > 0 ? 'down' : 'up'}">${risk.weekCostM > 0 ? 'Risk' : 'Safer'} ${moneyDelta(-risk.weekCostM)}</span>${ring}`
}

/** A move of the value with its cause in a word, as the ghost says a cause. */
export function moveNote(move: ConsoleView['moves'][number]): string {
  return `<span class="${move.deltaM >= 0 ? 'up' : 'down'}">${moneyDelta(move.deltaM)}</span> <span class="dim">${esc(move.word)}</span>`
}

/** Series B as a moment: its name and its money large; the advisor says the line (one sentence, not two). */
export function seriesBCard(b: NonNullable<ConsoleView['seriesB']>): string {
  return `<div class="dp-moment"><small>${esc(b.title)}</small><b>${money(b.amountM)}</b></div>`
}
