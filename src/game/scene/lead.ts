/**
 * R95(c), light leads; R126 (a), one lead: the next place to go, which the night marks with its one chevron
 * (marks.ts), from the map you picked up. The view names the places in order (MapView.leads: the route's relay
 * while dead, the first rifle's station while you are unarmed, the errands still dead nearest first, the
 * strongpoint's doorway); the lead is the first. Nothing before the map is in your hands. R126 (b): a press the
 * rules refused for want of power (a dead station, the barred door) turns the lead to the relays it waits for,
 * nearest first, until they are on.
 *
 * Round twelve (R126's addition of 12:46Z: "the V stands only over the place where E or the door works"): the
 * lead's place is where something happens (a relay's box, a station's cell, the strongpoint's doorway), and
 * `toward` is the next point of the walk there that you can walk straight to (the rules' nav), so the V hangs
 * only over the place and the way there is the edge arrow's.
 */
import type { Signal } from '../../assets/looks/brochure/signals.ts'
import type { FirstPersonView, LeadPlace } from '../../contract/view.ts'

export interface Lead {
  /** Where something happens, world metres. */
  readonly x: number
  readonly z: number
  /** The kind of place it is, by the kind of light that place carries. */
  readonly kind: Signal
  /** Where to head now, world metres: the place itself when `clear`, else the next point of the walk there. */
  readonly toward: { readonly x: number; readonly z: number }
  /** The place is a straight walk away: the V may stand over it. */
  readonly clear: boolean
  /** Something happens where you stand: E's prompt is up, or the door has opened. The chevron has done its work. */
  readonly here: boolean
  /** Look round twenty-four (R157 (4)): the lit way the eye can see (FirstPersonView.litAhead), world metres. */
  readonly lit?: readonly { readonly x: number; readonly y: number; readonly z: number }[]
}

const KIND: Readonly<Record<LeadPlace['kind'], Signal>> = { relay: 'fault', station: 'staffed', goal: 'rescue' }

/** `metres` is a site cell's side. */
export function createLead(metres: number): (view: FirstPersonView) => Lead | null {
  // R126 (b): the relays (site cells, as the map's markers place them) the last refused press waits for.
  let asked: readonly { readonly x: number; readonly y: number }[] = []
  return (view) => {
    if (view.refused && view.refused.waitingFor.length > 0) asked = view.refused.waitingFor
    const leads = view.hud.map?.leads
    if (!leads || leads.length === 0) return null
    const relays = leads.filter((l) => l.kind === 'relay')
    const named = (c: { readonly x: number; readonly y: number }) => relays.find((l) => Math.abs(l.at.x / metres - c.x) < 1e-6 && Math.abs(l.at.z / metres - c.y) < 1e-6)
    asked = asked.filter((c) => named(c) !== undefined)
    const eye = view.camera.at
    const wanted = asked.map(named).filter((l): l is LeadPlace => l !== undefined).sort((a, b) => Math.hypot(a.at.x - eye.x, a.at.z - eye.z) - Math.hypot(b.at.x - eye.x, b.at.z - eye.z))[0]
    // Round nine (stranger B: "the red diamond vanishes between switches for minutes"): the lead is always on
    // something; after the route, the errands still dead, then the way out. A relay no errand needs is led to
    // only when a refused press asked for it.
    const lead = wanted ?? leads.find((l) => l.why !== 'other')
    if (!lead) return null
    return { x: lead.at.x, z: lead.at.z, kind: KIND[lead.kind], toward: lead.toward, clear: lead.clear, here: lead.here, ...(view.litAhead ? { lit: view.litAhead } : {}) }
  }
}
