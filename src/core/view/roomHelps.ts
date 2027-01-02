/** What makes room at a pen or a ride where people were turned away. */
import { TOWER } from '../data/frontBack.ts'
import { runFor, trainsMost } from '../frontback/coaster.ts'
import { coasterById } from '../frontback/coasterRead.ts'
import { cabinsMost, lineById, ropeOf } from '../frontback/line.ts'
import { openTo, penById, type FbPark } from '../frontback/park.ts'
import { towerCard } from './fbView.ts'
import { ROOM_HELPS } from './runWords.ts'

/** What would take more people where there was no room, as this zoo stands; '' where nothing would (day-1 saw them give up for days and never found what to do about it). */
export function roomHelps(park: FbPark, id: number): string {
  const line = lineById(park, id), coaster = coasterById(park, id), pen = penById(park, id)
  if (line) return line.cabins < cabinsMost(line, ropeOf(park, line).long) ? ROOM_HELPS.cabins : ''
  if (coaster) return coaster.trains < trainsMost(runFor(coaster)!) ? ROOM_HELPS.trains : ''
  if (!pen || pen.tower || openTo(park) < TOWER.round) return ''
  return towerCard({ ...park, cashM: 1e6 }, id).offer ? ROOM_HELPS.tower : ''
}
