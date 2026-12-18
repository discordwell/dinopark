/**
 * R95(c), light leads: which light the night draws larger than its kind (LEAD), from the man's route
 * on the map you picked up. Before the route's relay is on, its dead red pair: from the map's spot it is
 * the light to walk to. Once on, the panes of the station it woke, until you have stood at that station;
 * then the nearest relay still dead, and once none is, the way out. Nothing before the map is in your hands.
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
    const within = LEAD.withinCells * metres
    if (relay && !relay.done) return { x: relay.x * metres, z: relay.y * metres, kind: 'fault', within }
    const station = map.route.find((s) => s.kind === 'station')
    if (station) {
      const key = `${station.x},${station.y}`
      const [x, z] = [station.x * metres, station.y * metres]
      if (Math.hypot(view.camera.at.x - x, view.camera.at.z - z) <= LEAD.reachedMetres + within) reached.add(key)
      if (!reached.has(key)) return { x, z, kind: 'staffed', within }
    }
    // Round nine (stranger B: "the red diamond vanishes between switches for minutes; keep a marker for
    // the next switch on screen at any distance"): after the station, the nearest relay still dead, then
    // the way out.
    const { x: ex, z: ez } = view.camera.at
    const dead = map.markers
      .filter((m) => m.kind === 'relay')
      .map((m) => ({ x: m.x * metres, z: m.y * metres }))
      .sort((a, b) => Math.hypot(a.x - ex, a.z - ez) - Math.hypot(b.x - ex, b.z - ez))[0]
    if (dead) return { ...dead, kind: 'fault', within }
    const goal = map.route.find((s) => s.kind === 'goal')
    return goal ? { x: goal.x * metres, z: goal.y * metres, kind: 'rescue', within } : null
  }
}
