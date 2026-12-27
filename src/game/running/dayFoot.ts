/**
 * The foot of a card on which a day is laid out (the town's last one, lastDayCard.ts; one of his own, areas/ownDayCard.ts): what holds it or changes it, and
 * what calls it off. Everything else on the card scrolls over it, and the card is as tall whatever lies on it. One row more in the list had put "Call it off,
 * $88.0M back" where "Change it" had been, and a whole day was gone with one press (day-3b, D318). So calling off a day that is paid for asks once besides.
 */
import { esc } from '../builder/panels.ts'
import { SURE, steady } from './twice.ts'

export const DAY_CARD_CSS = `
.day-card{display:flex;flex-direction:column;overflow:hidden}
.day-card .all{flex:1;min-height:0;overflow:auto;scrollbar-width:thin}
.day-card .foot{flex:none;padding-top:8px;border-top:1.5px solid #12384929}
.day-card .foot .off{display:block;width:100%;margin-top:5px;font-size:12.5px;min-height:26px}
.day-card .foot .off.sure{background:#c0341f;border-color:#123849;color:#fff}
`
/** What stands over the foot, and the foot. `go`: the button that holds it, whole. */
export const dayCard = (all: string, go: string, off: string): string => `<div class="all" data-scrolls="all">${all}</div><div class="foot">${go}${off}</div>`
/** `says`: "Call it off, $88.0M back". `sure`: it has been pressed once. */
export const offButton = (says: string, sure: boolean): string =>
  `<button class="ghost off${sure ? ' sure' : ''}" data-action="off">${sure ? steady(esc(SURE(says)), esc(says)) : steady(esc(says), esc(SURE(says)))}</button>`
