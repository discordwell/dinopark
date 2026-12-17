import { define } from '../definition.ts'
import { effect, flecks, kite } from '../fx-stock.ts'
import { Cut, arc, brick, red, tau } from '../ink.ts'

export default define('fx.blood', (press) => {
  const m = new Cut(press)
  kite(m, press.night ? '#9c1421' : red, press.night ? '#550915' : brick)
  // The hit has no facing. Spread the marks around the impact, with
  // enough depth to break the surface of a coat or a leg. No upwards jet.
  const drops = flecks(m, 7, (part, i, u) => {
    const [x, z] = arc(i, 7), lift = 0.09 * ((i * 3) % 5 - 1)
    const t = 0.31 + 0.69 * u
    const r = (0.46 + 0.09 * (i % 3)) * t
    const w = (i % 3 === 0 ? 0.064 : 0.041) * (1 - u ** 2)
    part.position.set(x * r, lift * t - 0.39 * u * u, z * r)
    part.rotation.set(1.35 - lift * 2 + u, i * tau / 7, 0, 'YXZ')
    part.scale.set(w, w * 2.1, w)
  })
  return effect([drops.mesh], 'attack', 0.56, drops.pose)
})
