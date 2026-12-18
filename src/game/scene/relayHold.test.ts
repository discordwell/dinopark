import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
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
