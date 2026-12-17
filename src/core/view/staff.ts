/** R37: the members of the detail as the first half shows them, on their stations and in small breakouts. */
import type { MemberId, SiteCell } from '../../contract/ids.ts'
import type { ParkState } from '../../contract/park.ts'
import type { StaffView, StationStaffView } from '../../contract/view.ts'
import { stationMember } from '../ops/response.ts'

/** A member as the screens show them: the portrait's roster index and the name; null for nobody. */
export function staffOf(park: Pick<ParkState, 'detail'>, member: MemberId | null): StaffView | null {
  const m = member === null ? undefined : park.detail.find((d) => d.id === member)
  return m ? { member: Number(m.id), name: m.name } : null
}

/** The member at `station`, as shown. */
export const stationStaff = (park: Pick<ParkState, 'detail' | 'stations'>, station: SiteCell): StaffView | null => staffOf(park, stationMember(park, station))

/** Every station with the member who staffs it. */
export const allStationStaff = (park: Pick<ParkState, 'detail' | 'stations'>): StationStaffView[] =>
  park.stations.flatMap((station) => {
    const staff = stationStaff(park, station)
    return staff ? [{ station, staff }] : []
  })
