import { cream, gold, ink, sea, tile, type V } from '../ink.ts'
import { kit, cut, bolt, SetPiece } from './stock.ts'
import { part } from './wreck.ts'

export type Job = 'ready' | 'taken'

// Units have the same sockets and carrying handle at both ends of
// the route. The key belongs on the moving crossbar, not the mast.
export function job(set: SetPiece, at: V, state?: Job) {
  if (!state) return set.finish()
  const on = state === 'taken'
  const mast = set.add(kit('marker.relay', 0, on ? 'on' : 'dead'), at)
  const m = cut()
  m.box(ink, 0, 1.25, 0, 1.16, 0.76, 0.54)
  for (const s of [-1, 1]) {
    m.box(sea, s * 0.506, 1.39, 0, 0.17, 0.91, 0.58)
    m.box(cream, s * 0.51, 1.45, 0.3, 0.046, 0.69, 0.04)
    m.box(gold, s * 0.501, 1.82, 0, 0.19, 0.067, 0.59)
  }
  if (!on) m.at([0, 1.34, 0.13], 0, () => part(m))
  for (const s of [-1, 1]) {
    m.at([0, 1.43, s * 0.422], s < 0 ? Math.PI : 0, () => bolt(m, on, [0, 0, 0], 0.47))
  }
  const mount = m.finish()
  mount.position.set(...at)
  const bar = cut()
  bar.surface = tile.lens
  bar.box(on ? '#394743' : '#ffbc45', 0, 0, 0.45, 1.33, 0.19, 0.13)
  for (const s of [-1, 1]) bar.panel(ink, 0.48 * s, 0, 0.519, 0.083, 0.19)
  const handle = bar.finish()
  handle.name = 'job-grip'
  mount.add(handle)
  handle.position.y = on ? 0.82 : 1.82
  set.root.add(mount)
  set.lights.push([at[0], at[1] + 2.35, at[2] + 1.24, 4.5])
  if (on) return set.finish({ on: 1 })
  const asset = set.finish({ dead: 1, hold: 1 }, (clip, t) => {
    const share = clip === 'hold' ? Math.min(1, Math.max(0, t)) : 0
    handle.position.y = 1.82 - share
    mast.setPose(share ? 'hold' : 'dead', share)
    for (const lamp of set.root.userData.lights) {
      if (lamp[4] === 'fault' || lamp[4] === 'holding') lamp[4] = share ? 'holding' : 'fault'
    }
  })
  return asset
}
