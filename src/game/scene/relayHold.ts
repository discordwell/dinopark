/**
 * Reading the night (docs/art/looks/brochure.md "Relay state", R87): a relay held part way poses its
 * box and its beacon at the hold's share, the breaker's lever and the beacon's half-white diamond moving
 * as you hold; the share is FirstPersonView.holds' (kept when you let go, R19). The kit's 'hold' clip is
 * one second addressed by fraction, so every hold length shows the same progress. Round nine: both
 * strangers through the test door held E with "nothing on screen moving" and let go thinking it broken.
 */
import type { EntityView, FirstPersonView } from '../../contract/view.ts'

export function heldRelays(entities: readonly EntityView[], holds: FirstPersonView['holds']): readonly EntityView[] {
  if (!holds || holds.length === 0) return entities
  const share = new Map(holds.map((h) => [h.key.slice(h.key.indexOf(':') + 1), h.share]))
  return entities.map((e) => {
    if (e.clip !== 'dead' || (e.asset !== 'relay.box' && e.asset !== 'marker.relay')) return e
    const s = share.get(e.key.slice(e.key.indexOf(':') + 1))
    return s === undefined || s <= 0 ? e : { ...e, clip: 'hold', clipTime: Math.min(1, s) }
  })
}
