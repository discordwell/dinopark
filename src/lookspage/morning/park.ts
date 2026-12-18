import type { EntityView } from '../../contract/view.ts'
import { repairPieces, wreathPieces } from '../../assets/looks/brochure/index.ts'
import { layout } from '../back/layout.ts'

// Keep the two yards, lamp posts, arrival, guests, exhibits and foliage
// from the front/back cost survey. Add the current two-cell station.
export function survey(after: boolean) {
  const frame = layout('far')
  const { entities, meadow } = frame
  const station: EntityView = {
    asset: 'station.security',
    key: 'building:7',
    at: { x: 264, y: 0, z: 144 },
    variant: 12,
    scale: (48 * 0.86) / 6.85,
    clip: null,
    clipTime: 0,
    length: null,
    facing: 0,
    tint: 'none',
  }
  entities.push(station)
  meadow.keepFree.push({ x: 264, z: 144, r: 29 })
  if (!after) return frame
  entities.push(...wreathPieces(station, ['Okafor']))
  // The study uses separate bays. Regroup the east edge into a run,
  // the form in which fbScene supplies a side without a gate.
  for (const [x, z, length, start] of [
    [240, 156, 72, 1],
    [528, 324, 120, 3],
  ] as const) {
    const side = entities.filter(
      (e) => e.asset.startsWith('fence.') && e.at.x === x && Math.abs(e.at.z - z) < length / 2,
    )
    if (side.length !== length / 8) throw Error('Missing bay')
    for (const bay of side) entities.splice(entities.indexOf(bay), 1)
    entities.push(...repairPieces({ ...side[0]!, at: { x, y: 0, z }, length }, start))
  }
  return frame
}
