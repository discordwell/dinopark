/**
 * The night over a scripted builder's zoo with a coaster, for the tests of the brake, the train and the seat (R326, R438): the first zoo that has all they need. They named theirs by its
 * number, and stood red the day the run of months changed what is built there (2026-12-27), as the islands had (isleWith.ts).
 */
import type { BreachAct } from '../../contract/game.ts'
import type { PackId, Seed } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CoasterWay } from '../../contract/ownPark.ts'
import { pensOfPacks } from '../breach/animals/alongside.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { nightOf } from '../frontback/night.ts'
import type { FbPark } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import { atTheDoor } from './cut.ts'
import { headed } from './ownZoo.ts'

/** Who about it matters to a train: a free pair of a pen that answered it by day, one of a pen that did not, and a pen that answered with a large animal in it. */
export interface Beside { readonly ran: PackId; readonly other: PackId; readonly large: CoasterWay['of']['answers'][number] }
export function besideIt(level: BreachLevel, c: CoasterWay): Beside | null {
  const answered = new Set(c.of.answers.map((a) => a.pen)), of = pensOfPacks(level), free = (level.prowl?.rounds ?? []).filter((r) => r.pen === undefined && r.habit === 'rounds').map((r) => r.pack)
  const ran = free.find((k) => answered.has(of.get(k)!)), other = free.find((k) => of.get(k) !== null && !answered.has(of.get(k)!))
  const large = c.of.answers.find((a) => level.rooms!.some((r) => r.hatches.some((h) => h.pen === a.pen && h.keeps !== undefined && h.keeps.pack === null)))
  return ran === undefined || other === undefined || !large ? null : { ran, other, large }
}

/** With his seat free on its first coaster, all of those beside it, and a big one about. */
export function coasterNight(from = 1): { readonly seed: number; readonly park: FbPark; readonly night: BreachAct } {
  for (let seed = from; seed < from + 24; seed++) {
    const { park } = playRunning(seed, 'follower', { days: 16, leaves: true, lines: 'good', coasters: 'good' }).run
    if (!park.coasters?.length) continue
    const his = headed(park), night = withOneNight(atTheDoor(nightOf(his, seed as Seed).act)), c = night.level.own?.coasters?.[0]
    if (c?.free && night.level.bigOne && besideIt(night.level, c)) return { seed, park: his, night }
  }
  throw new Error(`none of the zoos ${from} to ${from + 23} has a coaster with all of it beside`)
}
