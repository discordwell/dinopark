import { Cut, define, instance, random, tile, type V } from '../kit.ts'

// Broad leaves and flat, cupped flowers read at both plan and shoe height.
// Keep red out of the night print, including the signal separation.
export default define('plant.meadow', (press, variant) => {
  const m = new Cut(press), v = Math.abs(variant % 4)
  const r = random(5993 + v * 1783)
  const colours = ['#ff6340', '#fffbea', '#ffcf1c', '#fff1a0']
  if (v === 3) {
    m.disc('#debd64', 0, .017, 0, 7.3, 3.7, 15, .17)
    m.disc('#ffe195', -1.6, .023, .59, 5.21, 2.64, 11, .19)
    for (let i = 0; i < 3; i++) {
      const x = i*2.8 - 3.7, z = i === 1 ? -.81 : .51, s = i === 1 ? 1.26 : .72
      m.lathe((_, j) => ['#a47756', '#d59765', '#ffcb85'][j]!,
        [[0, 1.51*s, 1.24*s, x,z], [.31*s, 1.55*s, 1.19*s, x,z],
          [.91*s, 1.18*s, .81*s, x-.1,z], [s, .86*s, .49*s, x-.35,z]], 5)
    }
  }
  if (m.night) m.surface = tile.brush
  for (let i = 0; i < (v === 3 ? 12 : 28); i++) {
    const x = (r()-.5)*15.9
    const z = (r()-.5)*4.1 + 1.37*Math.sin(x*.53+v)
    const w = .39+.43*r(), h = .43+.4*r()
    const col = m.night ? '#d7d9bf' : colours[i % 5 ? v : (v+1)%3]!
    const base: V = [x,0,z]
    for (let j = -1; j <= 1; j++) {
      m.tri(j ? '#459d43' : '#86bd35',base,[x+j*w*.56-.25,.05,z+.49],[x+j*w,h*.87,z+j*.66])
    }
    m.tri(m.night ? '#878976' : '#dd8138',base,[x-w,h,z],[x+w,h,z])
    const a: V = [x-w,h,z], b: V = [x+w,h,z], c: V = [x,h-.09,z+.78*w]
    m.tri(col,a,c,b)
    m.tri(col,a,b,[x-.14,h+.15,z-.88*w])
    m.tri(m.night ? '#eff0da' : '#ffdf51',[x-.22,h+.06,z],[x+.13,h+.1,z+.19],[x+.1,h+.16,z-.26])
  }
  return instance(m.finish(false))
})
