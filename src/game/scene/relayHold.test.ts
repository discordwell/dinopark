import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { windowsLit } from '../../assets/looks/brochure/power.ts'
import { RELAY_LOOK } from '../../core/data/look.ts'
import { heldRelays } from './relayHold.ts'

const entity = (key: string, asset: EntityView['asset'], clip: string): EntityView =>
  ({ key, asset, at: { x: 0, y: 0, z: 0 }, facing: 0, clip, clipTime: 0, scale: 1, variant: 0, tint: 'none' }) as unknown as EntityView

describe('a relay held part way', () => {
  // Found by both strangers through the test door (round nine): holding E at a relay, nothing in the
  // frame moved for 10 to 60 seconds, and each let go thinking it broken. The box and beacon now pose at the share.
  it('poses its box and beacon at the hold share, and leaves others as they are', () => {
    const out = heldRelays(
      [entity('relay:2', 'relay.box', 'dead'), entity('beacon:2', 'marker.relay', 'dead'), entity('relay:3', 'relay.box', 'dead'), entity('relay:4', 'relay.box', 'on')],
      [{ key: 'relay:2', at: { x: 0, y: 0, z: 0 }, share: 0.4 }, { key: 'relay:4', at: { x: 0, y: 0, z: 0 }, share: 0.5 }],
    )
    expect(out.map((e) => [e.clip, e.clipTime])).toEqual([['hold', 0.4], ['hold', 0.4], ['dead', 0], ['on', 0]])
  })
})

describe('the box\'s windows while a relay is held', () => {
  // Found by stranger F (notes/play/breach-f/165.jpg, round ten's build): every window of a box lit and HOLD E
  // still shown, three holds more before the breaker came. A window lit at the start of its part (a ceiling), so
  // the last lit with a sixth of the hold to go. Now each lights for a whole part held, as the HUD's bar marks it.
  it('lights all of them only when the hold is done, and as many as the bar\'s whole parts', () => {
    const n = RELAY_LOOK.windows
    expect(windowsLit(0, n)).toBe(0)
    expect(windowsLit(0.01, n)).toBe(0)
    expect(windowsLit((n - 0.5) / n, n)).toBe(n - 1)
    expect(windowsLit(0.999, n)).toBe(n - 1)
    expect(windowsLit(1, n)).toBe(n)
    for (let k = 0; k <= n; k++) expect(windowsLit(k / n, n)).toBe(k)
  })
})
