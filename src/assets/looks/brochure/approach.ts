import type { EntityView } from '../../../contract/view.ts'
import { arc, blue, type Cut, gold, paper, red, tile, type V } from './ink.ts'

// Shared terracotta border, shell ground and a three-toed fan of cut glass.
// Radius and rise are independent. Never scale the lifts along with the fan.
export function mosaic(m: Cut, radius: number) {
  const before = m.surface
  m.surface = m.night ? tile.leaflet : tile.enamel
  const edge = (i: number): V => {
    const [x, z] = arc(i, 16)
    return [x * radius, 0, z * radius]
  }
  for (let i = 0; i < 16; i++) m.tri([red, gold, blue, gold][i % 4]!, [0, 0, 0], edge(i), edge(i + 1))
  m.disc(paper, 0, 0.003, 0, radius * 0.76, radius * 0.76, 12)
  for (let i = -1; i <= 1; i++) {
    const p = (x: number, z: number): V => [radius * (x + i * 0.18), 0.007, radius * z]
    const base = p(0, 0.55 - Math.abs(i) * 0.21)
    const crown = p(i * 0.344, -0.66 + Math.abs(i) * 0.26)
    const u = p(i * 0.13 - 0.135, -0.15),
      v = p(i * 0.13 + 0.135, -0.15)
    m.tri(i ? blue : red, base, u, crown)
    m.tri(i ? '#13859c' : '#ff8d29', base, crown, v)
  }
  m.surface = before
}

/** The station plan moves the shell 1.44 m right to allow for the jeep.
 * Snap back to its cell centre. Do not shift a night door or the building. */
export function servicePad(building: EntityView): EntityView {
  const { x, z } = building.at
  return {
    key: building.key + ':pad',
    asset: 'ground.service-road',
    variant: 16,
    at: { x: 24 * Math.floor(x / 24) + 12, y: 0.014, z: 24 * Math.floor(z / 24) + 12 },
    facing: 0,
    scale: 1,
    clip: null,
    clipTime: 0,
    length: null,
    tint: building.tint,
  }
}

/** Once on the original plan. N/E/S/W joints meet the road, walk or
 * building next door. Lab and hall already own two-cell aprons. */
export function serviceApproaches(plan: readonly EntityView[]): EntityView[] {
  const pads: EntityView[] = []
  const walks = new Set<string>(),
    aprons = new Set<string>(),
    junctions = new Set<string>()
  const key = (x: number, z: number) => x + ',' + z
  for (const e of plan) {
    const { x, z } = e.at
    if (e.asset === 'building.bunker' || e.asset === 'building.strongpoint' || e.asset === 'station.security') {
      const pad = servicePad(e)
      pads.push(pad)
      junctions.add(key(pad.at.x, pad.at.z))
    } else if (e.asset === 'building.lab' || e.asset === 'building.visitor-center') {
      for (const dx of [-12, 12]) for (const dz of [-12, 12]) aprons.add(key(x + dx, z + dz))
    } else if (e.asset === 'ground.service-road' && (e.variant ?? 0) < 32) junctions.add(key(x, z))
    else if (e.asset === 'ground.path') walks.add(key(x, z))
  }
  const result = plan.map((e) => {
    const road = e.asset === 'ground.service-road'
    // Keeper lanes join only lanes and explicit gate ports, even beside a walk.
    if (road && (e.variant === 16 || (e.variant ?? 0) >= 32)) return e
    if (!road && e.asset !== 'ground.path') return e
    const { x, z } = e.at
    let mask = road ? 0 : (e.variant ?? 0)
    const neighbours = [
      [x, z - 24],
      [x + 24, z],
      [x, z + 24],
      [x - 24, z],
    ] as const
    for (const [i, [a, b]] of neighbours.entries()) {
      const k = key(a, b)
      if (aprons.has(k)) {
        // The clipped two-cell aprons end several metres inside the survey.
        // Slip a short strip beneath the sill, only on sides with a real way in.
        pads.push({
          ...e,
          key: e.key + ':landing:' + i,
          asset: 'ground.path',
          variant: 0,
          at: { x: a, y: 0.015, z: b },
          facing: i % 2 ? Math.PI / 2 : 0,
          length: 8,
          scale: 1,
        })
      }
      if (aprons.has(k) || junctions.has(k) || (road && walks.has(k))) mask |= 1 << i
    }
    if (!road && (!e.variant || mask === e.variant)) return e
    return { ...e, key: e.key + ':join:' + mask, facing: 0, variant: mask }
  })
  return [...result, ...pads]
}
