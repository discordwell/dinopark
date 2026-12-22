/** An island played by a scripted player for a number of months: what it did and when, and how the island stood at each month's end. */
import { CLOCK } from '../data/areas.ts'
import type { ZooAtTheMove } from '../island/state.ts'
import { areaAct, landIsle, type AreaAct } from './acts.ts'
import { afterAct, monthOf, passDay } from './month.ts'
import { nextClick, type IslePlayer } from './players.ts'
import { readIsle, type HeldBy } from './reading.ts'
import type { Happened, Isle } from './state.ts'

export interface PlayedAct { readonly day: number; readonly act: AreaAct; readonly priceM: number }
export interface MonthRow { readonly month: number; readonly cashM: number; readonly guests: number; readonly wanted: number; readonly rooms: number; readonly heldBy: HeldBy; readonly takesM: number; readonly costsM: number }
export interface IsleGame { readonly isle: Isle; readonly acts: readonly PlayedAct[]; readonly happened: readonly (Happened & { readonly day: number })[]; readonly rows: readonly MonthRow[] }

/** A person looks and places about this often: a click every `days` at the soonest. */
const DAYS_A_CLICK = 5

export function playIsle(seed: number, zoo: Pick<ZooAtTheMove, 'cashM' | 'crates'>, player: IslePlayer, months: number): IsleGame {
  let isle = landIsle(seed, zoo)
  const acts: PlayedAct[] = [], happened: (Happened & { day: number })[] = [], rows: MonthRow[] = []
  for (let d = 0; d < months * CLOCK.days; d++) {
    if (d % DAYS_A_CLICK === 0) {
      const act = nextClick(isle, player)
      const out = act && areaAct(isle, act)
      if (act && out?.ok) {
        acts.push({ day: isle.day, act, priceM: out.priceM })
        const after = afterAct(out.isle)
        isle = after.isle
        happened.push(...after.happened.map((h) => ({ ...h, day: isle.day })))
      }
    }
    const p = passDay(isle)
    isle = p.isle
    happened.push(...p.happened.map((h) => ({ ...h, day: isle.day })))
    if (isle.day % CLOCK.days === 0) {
      const r = readIsle(isle)
      rows.push({ month: monthOf(isle.day), cashM: isle.cashM, guests: isle.guests, wanted: r.wanted, rooms: r.rooms, heldBy: r.heldBy, takesM: r.takesM, costsM: r.costsM })
    }
  }
  return { isle, acts, happened, rows }
}
