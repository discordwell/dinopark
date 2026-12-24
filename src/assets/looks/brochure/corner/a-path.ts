import type { Cut, V } from '../ink.ts'
import type { Stones } from './seam.ts'

// Each flag owns its whole bed of mortar. Keep the cuts and inlays inside
// that rectangle so that even two quite different masonries interlock.
export function stone(m: Cut, s: Stones, x: number, z: number, w: number, l: number, roll: number) {
  const { lies, joint, inks } = s
  const p = (u: number, v: number, y = 0): V => [x + (u - .5) * w, y, z + (v - .5) * l]
  const c = inks[roll < .42 ? 0 : roll < .78 ? 1 : 2]!
  const r = (roll * 17) % 1
  m.quad(joint, p(0,0,-.009), p(1,0,-.009), p(1,1,-.009), p(0,1,-.009))
  if (lies === 'clay') {
    const a = p(.039,.19), b = p(.25,.039), e = p(.96,.04), f = p(.96,.82), g = p(.79,.96), h = p(.04,.96)
    m.tri(s.soil.light, a, b, e)
    m.quad(c, a, e, f, h)
    m.tri(c, f, g, h)
    if (r < .32) m.tri(joint, p(.06,.97,.008), p(.21,.97,.008), p(.47,.51,.008))
    return
  }
  if (lies === 'snow' || lies === 'petals') {
    const k = (lies === 'snow' ? .1 : .19) + r * .064
    const a = p(.021,k), b = p(.021,1-k), e = p(.979,1-k), f = p(.979,k)
    m.quad(c, a, b, e, f)
    m.quad(lies === 'snow' ? '#f9fffe' : inks[0], a, f, p(1-k,.021), p(k,.021))
    m.quad(c, b, e, p(1-k,.979), p(k,.979))
    if (lies === 'petals' && r < .41)
      m.quad(s.edge[1], p(.23,.55,.01), p(.52,.23,.01), p(.72,.42,.01), p(.56,.78,.01))
    else if (lies === 'snow' && r < .22)
      m.quad('#ffffff', p(.32,.46,.01), p(.52,.19,.01), p(.64,.46,.01), p(.51,.8,.01))
    return
  }
  const t = lies === 'turf' ? .064 : .024
  m.quad(c, p(t,t), p(1-t,t), p(1-t,1-t), p(t,1-t))
  if (lies === 'turf') {
    m.tri(s.soil.bed, p(.01,.03,.008), p(.29,.03,.008), p(.01,.3,.008))
    if (r < .33) {
      m.tri(s.soil.floor, p(1,.68,.009), p(.69,.36,.009), p(.85,.81,.009))
      m.tri(s.soil.light, p(.92,.97,.009), p(.38,.7,.009), p(.84,.73,.009))
    }
  } else if (lies === 'sand') {
    m.quad(inks[0], p(.03,.55,.009), p(.32,.33,.009), p(.97,.28,.009), p(.52,.39,.009))
  } else if (r < .12) {
    for (const a of [-1, 0, 1]) m.tri(joint, p(.4 + a * .18,.55,.009), p(.6 + a * .18,.55,.009), p(.5 + a * .32,.18 + Math.abs(a) * .12,.009))
    m.tri(joint, p(.22,.56,.009), p(.78,.56,.009), p(.5,.84,.009))
  }
}

export function verge(m: Cut, s: Stones, short: boolean, roll: () => number) {
  const { soil, lies } = s, lo = short ? -3.4 : -12, len = short ? 6.8 : 8
  const n = lies === 'sand' ? 6 : 9
  const p = (i: number, x: number, y = -.016): V => [x, y, lo + len * i / n]
  let width = 1.47 + roll()
  for (let i = 0; i < n; i++) {
    const next = 1.42 + roll() * 1.34 + (lies === 'turf' ? .54 * (i % 2) : 0)
    const a = p(i,4 + width), b = p(i + 1,4 + next)
    const color = roll() > .25 ? soil.floor : soil.light
    m.quad(color, p(i,3.95), a, b, p(i+1,3.95))
    if (lies === 'clay' || lies === 'turf') {
      m.tri(soil.shade, a, b, p(i + .26, 4.86, -.012))
    }
    if (roll() < .65) {
      const u = i + .47, x = 4.6 + roll() * 2.43, w = lies === 'sand' ? .54 : .31
      m.quad(lies === 'petals' ? s.edge[1] : soil.dust, p(u, x-w,-.006), p(u-.26,x,-.006), p(u,x+w,-.006), p(u+.34,x,-.006))
    }
    width = next
  }
}
