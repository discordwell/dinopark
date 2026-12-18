/**
 * R95(d), nothing answers E with nothing: a station without power answers with a dead click (sounds.ts)
 * and a blink of its dead lamp. On the frame the rules refuse the press (FirstPersonView.refused.lamp),
 * that lamp and its post light and go dark again, BLINK.hz times a second for BLINK.seconds, on the
 * screen's clock.
 */
import type { FirstPersonView } from '../../contract/view.ts'
import { BLINK } from '../../core/data/look.ts'

export function createRefusalBlink(): (view: FirstPersonView, seconds: number) => FirstPersonView {
  let blink: { readonly key: string; readonly from: number } | null = null
  return (view, seconds) => {
    if (view.refused?.lamp) blink = { key: view.refused.lamp, from: seconds }
    if (!blink) return view
    const t = seconds - blink.from
    if (t >= BLINK.seconds) {
      blink = null
      return view
    }
    if (Math.floor(t * BLINK.hz * 2) % 2 === 1) return view
    const key = blink.key
    return {
      ...view,
      lamps: view.lamps.map((l) => (l.key === key ? { ...l, on: true } : l)),
      entities: view.entities.map((e) => (e.key === key && e.asset === 'prop.lamp' ? { ...e, clip: 'on' } : e)),
    }
  }
}
