/**
 * The night over a scripted builder's zoo with a coaster, for the tests of the brake, the train and the seat (R326, R438): the first zoo that has all they need. They named theirs by its
 * number, and stood red the day the run of months changed what is built there (2026-12-27), as the islands had (isleWith.ts).
 */
import type { BreachAct } from '../../contract/game.ts'
import type { PackId, Seed } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CoasterWay } from '../../contract/ownPark.ts'
import { pensOfPacks } from '../breach/animals/alongside.ts'
import { wayOutWhole } from '../breach/animals/bigOneNight.ts'
import { bigComesTo } from '../breach/animals/bigWay.ts'
import { onRails } from '../breach/coasters.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { hearsFar } from '../breach/train.ts'
import { ON_HIGH } from '../data/ownNight.ts'
import { nightOf } from '../frontback/night.ts'
import type { FbPark } from '../frontback/park.ts'
import { add, type Spot } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { playRunning } from '../running/play.ts'
import { atTheDoor } from './cut.ts'
import { headed } from './ownZoo.ts'

type Answer = CoasterWay['of']['answers'][number]
/** Who about it matters to a train: a free pair of a pen that answered it by day, and how; one of a pen that did not; and a pen that answered with a large animal in it. */
export interface Beside { readonly ran: PackId; readonly answer: Answer; readonly other: PackId; readonly large: Answer }
export function besideIt(level: BreachLevel, c: CoasterWay): Beside | null {
  const by = new Map(c.of.answers.map((a) => [a.pen, a])), of = pensOfPacks(level), free = (level.prowl?.rounds ?? []).filter((r) => r.pen === undefined && r.habit === 'rounds').map((r) => r.pack)
  const ran = free.find((k) => by.has(of.get(k)!)), other = free.find((k) => of.get(k) !== null && !by.has(of.get(k)!))
  const large = c.of.answers.find((a) => level.rooms!.some((r) => r.pens.some((h) => h.pen === a.pen && h.keeps !== undefined && h.keeps.pack === null)))
  return ran === undefined || other === undefined || !large ? null : { ran, answer: by.get(of.get(ran)!)!, other, large }
}
/** Ground well off the middle of the stretch a pen ran along, that the big one can walk from; null: none. */
export function bigBeside(level: BreachLevel, c: CoasterWay, a: Answer): Spot | null {
  const mid = onRails(c, (a.from + a.to) / 2)
  wayOutWhole(level)
  return [45, -45, 60, -60].map((off) => bigComesTo(level, add(mid, { x: -mid.way.z * off, z: mid.way.x * off }))).find((q) => q !== null) ?? null
}
/** Whether one walks under its rails wherever they run: none of it goes down into a tunnel or along the ground. */
function clearUnder(level: BreachLevel, c: CoasterWay): boolean {
  for (let m = 0; m < c.long; m += 2) { const p = onRails(c, m); if (p.y - groundAt(level, p) <= 2.6) return false }
  return true
}

/** With his seat free on its first coaster, two ladders down from its head, that head so high that he hears nearly as far from it as from anywhere (ON_HIGH), all of those beside it, room under it, and a big one that has somewhere to come from: the first from this number on. */
export function coasterNight(from: number): { readonly seed: number; readonly park: FbPark; readonly night: BreachAct } {
  for (let seed = from; seed < from + 24; seed++) {
    const { park } = playRunning(seed, 'follower', { days: 16, leaves: true, lines: 'good', coasters: 'good', answers: 'closed' }).run
    if (!park.coasters?.length) continue
    const his = headed(park), night = withOneNight(atTheDoor(nightOf(his, seed as Seed).act)), { level } = night, c = level.own?.coasters?.[0]
    if (!c?.free || c.ladders.length < 2 || !level.bigOne || !clearUnder(level, c) || hearsFar(level, { at: { x: c.top.at.x, z: c.top.at.z }, feet: c.top.at.y }) <= 1 + (ON_HIGH.hears - 1) * 0.8) continue
    const beside = besideIt(level, c)
    if (beside && bigBeside(level, c, beside.answer)) return { seed, park: his, night }
  }
  throw new Error(`none of the zoos ${from} to ${from + 23} has a coaster with a high head, two ladders, room under it and all of those beside it`)
}
