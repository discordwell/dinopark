/**
 * R87: when a relay comes on, the lamps it feeds come on along the walk one after another away from
 * you, RELAY_LOOK.lampEverySeconds apart in order of their distance from where you stood: the reward,
 * and the way you should now run. The rules light them all in one tick; the screen keeps each one
 * dark until its turn, its light and its post's clip alike. Lamps lit when the screen first sees
 * them (a load, the first frame) are lit at once.
 */
import type { FirstPersonView } from '../../contract/view.ts'
import { RELAY_LOOK } from '../../core/data/look.ts'

export function createLampWave(): (view: FirstPersonView, seconds: number) => FirstPersonView {
  /** Each lit lamp's time to come on, on the screen's clock. */
  const due = new Map<string, number>()
  let first = true
  return (view, seconds) => {
    const eye = view.camera.at
    const fresh = view.lamps.filter((l) => l.on && l.key.startsWith('lamp:') && !due.has(l.key))
    fresh
      .map((l) => ({ key: l.key, far: Math.hypot(l.at.x - eye.x, l.at.z - eye.z) }))
      .sort((a, b) => a.far - b.far)
      .forEach((l, i) => due.set(l.key, first ? seconds : seconds + i * RELAY_LOOK.lampEverySeconds))
    first = false
    // A lamp gone dark (a reload to before its relay) waits for its relay again.
    for (const key of due.keys()) if (!view.lamps.some((l) => l.key === key && l.on)) due.delete(key)
    const waiting = new Set([...due].filter(([, at]) => at > seconds).map(([key]) => key))
    if (waiting.size === 0) return view
    return {
      ...view,
      lamps: view.lamps.map((l) => (waiting.has(l.key) ? { ...l, on: false } : l)),
      entities: view.entities.map((e) => (waiting.has(e.key) && e.asset === 'prop.lamp' ? { ...e, clip: 'dead' } : e)),
    }
  }
}
