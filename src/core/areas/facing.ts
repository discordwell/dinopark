/** Which way round a thing in hand stands on the island (R312): what each way comes to there, read from the island as the click would leave it. */
import { bestWay, type Way } from '../frontback/facing.ts'
import { TURNS, type Turn } from '../frontback/park.ts'
import { tryKnown, type AreaAct, type Tried } from './acts.ts'
import { faultsOf, viewsLost } from './faults.ts'
import type { AreaReading } from './reading.ts'
import type { Isle } from './state.ts'
import type { HeartId } from '../data/areas.ts'
import { LENT_M } from './site.ts'

type Ok = Extract<Tried, { ok: true }>
export interface IsleWay extends Way { readonly tried: Ok }

/** What a click comes to for the thing it places, whose id in the area is `own`; `whom`: the pen a yard is for, and none but a place that feeds it feeds anybody. */
export function wayOf(t: Ok, area: HeartId, own: number, turn: Turn, whom?: number): IsleWay {
  const was = t.before.areas.find((a) => a.area.id === area)!, is = t.after.areas.find((a) => a.area.id === area)!
  const pen = is.site.pens.find((p) => p.pen.id === own), resort = is.resorts.find((r) => r.resort.id === own)
  const fed = is.site.pens.filter((p) => p.kept && !was.site.pens.find((q) => q.pen.id === p.pen.id)?.kept).map((p) => p.pen.id)
  const lay = (a: AreaReading): number => a.brood?.pairs.filter((p) => p.lays).length ?? 0, feeds = whom === undefined || fed.includes(whom) ? fed.length : 0
  return {
    tried: t, turn, priceM: t.priceM, guests: t.wanted, nests: lay(is) - lay(was), idle: pen ? !pen.kept : !resort && feeds === 0, faults: faultsOf(t, area, own, whom).length,
    fed: pen ? Number(pen.kept) : resort ? resort.views.length : feeds, clear: pen ? pen.spoiledBy.length === 0 : !resort?.loud,
    spoils: viewsLost(t, area, own).length + Math.max(0, (is.ride?.crossings ?? 0) - (was.ride?.crossings ?? 0)),
  }
}

/** Every way round the thing can stand there, by the act for each; the money is not asked. */
export const waysAt = (isle: Isle, area: HeartId, own: number, act: (turn: Turn) => AreaAct, turns: readonly Turn[] = TURNS, whom?: number): IsleWay[] =>
  turns.flatMap((turn) => { const t = tryKnown({ ...isle, cashM: LENT_M }, act(turn)); return t.ok ? [wayOf(t, area, own, turn, whom)] : [] })
export { bestWay }
