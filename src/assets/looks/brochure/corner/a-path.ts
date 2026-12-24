import type { Cut, V } from '../ink.ts'
import type { Stones } from './seam.ts'

// Each flag owns its whole bed of mortar. Keep the cuts and inlays inside
// that rectangle so that even two quite different masonries interlock.
export function stone(m: Cut, s: Stones, x: number, z: number, w: number, l: number, roll: number) {
  const { lies, joint, inks } = s
  const p = (u: number, v: number, y = 0): V => [x + (u - .5) * w, Math.min(0, y - .008), z + (v - .5) * l]
  const c = inks[roll < .42 ? 0 : roll < .78 ? 1 : 2]!
  const r = (roll * 17) % 1
  m.quad(joint, p(0,0,-.009), p(1,0,-.009), p(1,1,-.009), p(0,1,-.009))
  if (lies === 'clay') {
    const a = p(.039,.19), b = p(.25,.039), e = p(.96,.04), f = p(.96,.82), g = p(.79,.96), h = p(.04,.96)
    m.tri(s.soil.light, a, b, e)
    m.quad(c, a, e, f, h)
    m.tri(c, f, g, h)
    if (r < .21) {
      const mid = p(.32,.78,.008)
      m.tri(joint, p(.09,.97,.008), p(.21,.97,.008), mid)
      m.tri(joint, mid, p(.26,.77,.008), p(.37,.48,.008))
    }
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
  const t = lies === 'turf' ? .048 : .024
  m.quad(c, p(t,t), p(1-t,t), p(1-t,1-t), p(t,1-t))
  if (lies === 'turf') {
    m.tri(s.soil.bed, p(.01,.03,.008), p(.29,.03,.008), p(.01,.3,.008))
    if (r < .33) {
      m.tri(s.soil.floor, p(1,.68,.009), p(.69,.36,.009), p(.85,.81,.009))
      m.tri(s.soil.light, p(.92,.97,.009), p(.38,.7,.009), p(.84,.73,.009))
    }
  } else if (lies === 'sand') {
    if (r < .64) {
      m.quad(s.soil.trail, p(.03,.55,.009), p(.32,.33,.009), p(.97,.28,.009), p(.52,.39,.009))
      m.tri(inks[2], p(.03,.55,.009), p(.52,.39,.009), p(.8,.51,.009))
    }
  } else if (r < .12) {
    for (const a of [-1, 0, 1]) m.tri(joint, p(.4 + a * .18,.55,.009), p(.6 + a * .18,.55,.009), p(.5 + a * .32,.18 + Math.abs(a) * .12,.009))
    m.tri(joint, p(.22,.56,.009), p(.78,.56,.009), p(.5,.84,.009))
  }
}

export function verge(m: Cut, s: Stones, short: boolean, roll: () => number) {
  const { soil, lies } = s, lo = short ? -3.4 : -12, len = short ? 6.8 : 8
  const n = lies === 'sand' ? 6 : 9
  const p = (i: number, x: number, y = -.018): V => [x, y, lo + len * i / n]
  // Feather the ends that run up to the middle square. Leave room there for
  // another arm coming round the bend, with its own ragged edge.
  const width = (i: number) => {
    const t = Math.min(short ? i : n, n - i)
    const w = 1.94 + roll() * .97 + (lies === 'turf' ? .54 * (i % 2) : 0)
    return 4 + (t === 0 ? .63 : t === 1 ? w * .73 : w)
  }
  let x0 = width(0)
  for (let i = 0; i < n; i++) {
    const x1 = width(i + 1), a = p(i,x0), b = p(i+1,x1)
    const tint = roll(), under = tint > .18 ? soil.floor : soil.light
    m.quad(under, p(i,3.95), a, b, p(i+1,3.95))
    const u = i + .42, x = (x0 + x1) / 2
    if (lies === 'clay' || lies === 'turf') {
      if (tint > .39) m.tri(soil.shade, a, b, p(u, x - 1.1, -.011))
    } else if (lies === 'snow' || lies === 'sand') {
      m.quad(soil.trail, p(i,x0,-.013), p(u,x + .38,-.013), p(i+1,x1,-.013), p(u,x - .49,-.013))
    }
    if (roll() < .67) {
      const at = 4.49 + roll() * 2.46, w = lies === 'sand' ? .59 : .17 + .22 * tint
      m.quad(lies === 'petals' ? s.edge[1] : soil.dust, p(u,at-w,-.006), p(u-.26,at,-.006),
        p(u,at+w,-.006), p(u+.34,at,-.006))
    }
    x0 = x1
  }
}
