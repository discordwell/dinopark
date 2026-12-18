/**
 * R95(c), light leads; R126 (a), one lead: the next place to go, which the night marks with its one chevron
 * (marks.ts), from the man's route on the map you picked up. Before the route's relay is on, its dead red pair: from the map's spot it is
 * the light to walk to. Once on, the panes of the station it woke, while you are unarmed (R122, round ten:
 * that station has the first rifle, and a player who stood at it dark still needs it); then the nearest relay
 * still dead, and once none is, the way out. Nothing before the map is in your hands. R126 (b): a press the
 * rules refused for want of power (a dead station, the barred door) turns the lead to the relays it waits for,
 * nearest first, until they are on.
 */
import type { Signal } from '../../assets/looks/brochure/signals.ts'
import type { FirstPersonView } from '../../contract/view.ts'
import { LEAD } from '../../core/data/look.ts'

export interface Lead {
  /** The stop's cell centre in world metres. */
  readonly x: number
  readonly z: number
  /** The kind of place it is, by the kind of light that place carries. */
  readonly kind: Signal
  /**
   * Where the edge chevron aims, world metres: the next bend of the walk to the stop (the map's `via`, routeLeg's
   * corners), or the stop itself when it is next or off the route. Round ten (gameplay's hand play on compact:
   * walking straight at the chevron toward the first rifle's station, they stopped dead in the open for 30 s;
   * the walk there bends).
   */
  readonly toward: { readonly x: number; readonly z: number }
}

type Stop = NonNullable<FirstPersonView['hud']['map']>['route'][number]

/**
 * The point of the walk to `stop` to head for from `eye` (world metres): of the bends from the stop before and
 * the stop, the end of the stretch nearest you, or the next one once you are within LEAD.bendCells of it
 * (`from`, the stop before in site cells, starts the first stretch; without it you do).
 */
export function wayOn(stop: Pick<Stop, 'x' | 'y' | 'via'>, eye: { readonly x: number; readonly z: number }, metres: number, from?: { readonly x: number; readonly y: number }): { x: number; z: number } {
  const start = from ? [{ x: from.x * metres, z: from.y * metres }] : []
  const points = [...start, ...[...stop.via, stop].map((p) => ({ x: p.x * metres, z: p.y * metres }))]
  const off = (a: { x: number; z: number }, b: { x: number; z: number }): number => {
    const [ux, uz] = [b.x - a.x, b.z - a.z]
    const t = Math.max(0, Math.min(1, ((eye.x - a.x) * ux + (eye.z - a.z) * uz) / (ux * ux + uz * uz || 1)))
    return Math.hypot(eye.x - (a.x + ux * t), eye.z - (a.z + uz * t))
  }
  // Stretch -1 runs from you to the first bend: before the walk is joined, the first bend is the way on.
  let best = 0
  let bestOff = Math.hypot(eye.x - points[0]!.x, eye.z - points[0]!.z)
  for (let i = 1; i < points.length; i++) {
    const d = off(points[i - 1]!, points[i]!)
    if (d < bestOff) [best, bestOff] = [i, d]
  }
  if (start.length > 0) best = Math.max(best, 1)
  while (best < points.length - 1 && Math.hypot(eye.x - points[best]!.x, eye.z - points[best]!.z) <= LEAD.bendCells * metres) best++
  return points[best]!
}

/** `metres` is a site cell's side. */
export function createLead(metres: number): (view: FirstPersonView) => Lead | null {
  // R126 (b): the relays (site cells, as the map's markers place them) the last refused press waits for.
  let asked: readonly { readonly x: number; readonly y: number }[] = []
  return (view) => {
    if (view.refused && view.refused.waitingFor.length > 0) asked = view.refused.waitingFor
    const map = view.hud.map
    if (!map) return null
    const { x: ex, z: ez } = view.camera.at
    const nearest = (places: readonly { readonly x: number; readonly y: number }[]) =>
      places.map((p) => ({ x: p.x * metres, z: p.y * metres })).sort((a, b) => Math.hypot(a.x - ex, a.z - ez) - Math.hypot(b.x - ex, b.z - ez))[0]
    const deadRelays = map.markers.filter((m) => m.kind === 'relay')
    asked = asked.filter((c) => deadRelays.some((m) => Math.abs(m.x - c.x) < 1e-6 && Math.abs(m.y - c.y) < 1e-6))
    const wanted = nearest(asked)
    if (wanted) return { ...wanted, kind: 'fault', toward: wanted }
    const relay = map.route.find((s) => s.kind === 'relay')
    const eye = view.camera.at
    const before = (stop: Stop) => map.route[map.route.indexOf(stop) - 1]
    if (relay && !relay.done) return { x: relay.x * metres, z: relay.y * metres, kind: 'fault', toward: wayOn(relay, eye, metres, before(relay)) }
    const station = map.route.find((s) => s.kind === 'station')
    if (station && view.hud.roundsMax === 0) return { x: station.x * metres, z: station.y * metres, kind: 'staffed', toward: wayOn(station, eye, metres, before(station)) }
    // Round nine (stranger B: "the red diamond vanishes between switches for minutes; keep a marker for
    // the next switch on screen at any distance"): after the station, the nearest relay still dead, then
    // the way out.
    const dead = nearest(deadRelays)
    if (dead) return { ...dead, kind: 'fault', toward: dead }
    const goal = map.route.find((s) => s.kind === 'goal')
    return goal ? { x: goal.x * metres, z: goal.y * metres, kind: 'rescue', toward: wayOn(goal, eye, metres, before(goal)) } : null
  }
}
