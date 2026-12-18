/**
 * R95(c), light leads: which light the night draws larger than its kind (LEAD), from the man's route
 * on the map you picked up. Before the route's relay is on, its dead red pair: from the map's spot it is
 * the light to walk to. Once on, the panes of the station it woke, until you have stood at that station.
 * Nothing before the map is in your hands.
 */
import type { Signal } from '../../assets/looks/brochure/signals.ts'
import type { FirstPersonView } from '../../contract/view.ts'
import { LEAD } from '../../core/data/look.ts'

export interface Lead {
  /** The stop's cell centre in world metres. */
  readonly x: number
  readonly z: number
  /** The kind of mark it leads with. */
  readonly kind: Signal
  /** How near a mark must be to the centre, in metres, to be the stop's. */
  readonly within: number
}

/** `metres` is a site cell's side. */
export function createLead(metres: number): (view: FirstPersonView) => Lead | null {
  const reached = new Set<string>()
  return (view) => {
    const map = view.hud.map
    if (!map) return null
    const relay = map.route.find((s) => s.kind === 'relay')
    const dead = relay && map.markers.some((m) => m.kind === 'relay' && m.x === relay.x && m.y === relay.y)
    const within = LEAD.withinCells * metres
    if (relay && dead) return { x: relay.x * metres, z: relay.y * metres, kind: 'fault', within }
    const station = map.route.find((s) => s.kind === 'station')
    if (!station) return null
    const key = `${station.x},${station.y}`
    const [x, z] = [station.x * metres, station.y * metres]
    if (Math.hypot(view.camera.at.x - x, view.camera.at.z - z) <= LEAD.reachedMetres + within) reached.add(key)
    return reached.has(key) ? null : { x, z, kind: 'staffed', within }
  }
}
