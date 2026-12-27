import { Group } from 'three'
import { Cut, define, instance, PI, tile, type V } from '../kit.ts'

const RISES = 4.2, THINS = [6.4, 9.2] as const
// Across the hollow, depth, height of the curl, share of a rise already gone.
const places = [
  [-.91, -.14, .66, .56], [-.61, .36, .93, .11], [-.4, -.23, .8, .79],
  [-.15, .09, .98, .37], [.23, .34, .69, .91], [.46, -.18, .9, .23], [.77, .14, .81, .66],
] as const

// R418. The bed is still warm. Each thread draws up from the straw and
// trails away at the top. The origin is on the ground under the hollow.
export default define('prop.steam', (press) => {
  const root = new Group()
  const wisps = places.map((_, k) => {
    const m = new Cut(press)
    m.surface = tile.interlock
    // Seen from nine metres, where a pixel is five centimetres, and right under the heat lamp: strands as thin and as pale as steam is came out as white scratches (its picture in the game, 2026-12-27).
    const tones = ['#74574a', '#74574a', '#66534b', '#594b47', '#4a4341', '#3d393a', '#302e31']
    for (const thread of [0, 1]) {
      const edge = (i: number, side: number): V => {
        const t = i / 7, u = thread ? .21 + .63 * t : t
        const curl = .077 * Math.sin(6.1 * u + k * 1.8) + .13 * u * u
        const width = .006 + (thread ? .04 : .125) * Math.sin(PI * t) ** 1.2
        return [curl + thread * (.021 + .055 * Math.sin(PI * t)) + side * width, u, .19 - .5 * u + .031 * Math.sin(u * 5 + k) + side * width * (thread ? -.84 : .24)]
      }
      for (let i = 0; i < 7; i++) {
        const col = thread ? '#8a6b5b' : tones[i]!
        m.quad(col, edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1))
      }
    }
    const w = m.finish(false)
    root.add(w)
    return w
  })
  return instance(root, { on: 1e9 }, (_, t) => {
    wisps.forEach((w, k) => {
      const [x, z, height, phase] = places[k]!, u = (t / RISES + phase) % 1
      // The edge of the hollow cools first. Let even the last curl thin
      // continuously, without cutting a whole strip out in mid air.
      const cool = THINS[1] - 2 * Math.max(0, Math.abs(x) - .15)
      const heat = Math.max(0, Math.min(1, (cool - t) / (cool - THINS[0])))
      const stretch = Math.sin(PI * u), width = stretch * heat, length = stretch * Math.sqrt(heat)
      w.visible = width > .018
      w.position.set(x + .14 * u + .061 * Math.sin(t + k), .035 + u * u * 1.17, z)
      w.scale.set(width, height * length, length)
      w.rotation.y = .23 * Math.sin(.67 * t + k) + (k % 2 ? .31 : -.26)
    })
  })
})
