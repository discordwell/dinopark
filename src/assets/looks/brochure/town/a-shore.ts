import { random, tile, type Cut, type V } from '../ink.ts'
import type { TownHand } from './seam.ts'

const tar = '#101416', iron = '#20262a', timber = '#322e29'

export const wall: TownHand['wall'] = (m, a, b, high, thick, seed) => {
  const old = m.surface
  m.surface = tile.outcrop
  const r = random(13171*seed + 457)
  const dx = b[0]-a[0], dz = b[2]-a[2], run = Math.hypot(dx,dz), half = thick/2
  // Keep the pitch of the lane even between stones. The coping is wet on its broken edge.
  const p = (x: number, y: number, z: number): V =>
    [a[0] + dx*x + dz*z/run, a[1] + (b[1]-a[1])*x + y, a[2] + dz*x - dx*z/run]
  const h = high-0.19
  for (const k of [0,1]) m.quad(timber, p(k,-0.37,-half),p(k,-0.37,half),p(k,h,half),p(k,h,-half))
  for (const sign of [-1,1]) {
    const z = sign*(half-0.04)
    m.quad(tar,p(-0.015,-0.4,z),p(1.015,-0.4,z),p(1.015,h,z),p(-0.015,h,z))
    for (let row=0; row<3; row++) {
      let l = 0
      for (let i=1; i<=5; i++) {
        const end = i===5 ? 1 : (i - row%2*0.43 + r()*0.32)/5
        const u = sign*(half+r()*0.032), y = h*row/3, t = y+h/3
        const colour = ['#302e2a','#3b4040','#202527','#474742','#323835'][Math.floor(r()*5)]!
        m.quad(colour,p(l+0.01,y+r()*0.043,u),p(end-0.008,y,u),p(end-0.017*r(),t-0.031,u),p(l,t-r()*0.04,u))
        l=end
      }
    }
  }
  let l = 0
  for (let i=1; i<=5; i++) {
    const end = i===5 ? 1 : (i+0.36*r())/5
    const y = high+0.088*(r()-0.5), z = half+0.028
    const top = (x: number, s: number) => p(x,y+s*0.018,z*s*0.8)
    for (const sign of [-1,1]) {
      const u=sign*z
      m.quad(i%2 ? '#323434' : '#444642', p(l,h-0.03,u),p(end,h-0.03,u),p(end-0.006,y-0.067,u),p(l+0.006,y-0.09,u))
      m.quad('#515857',p(l+0.006,y-0.09,u),p(end-0.006,y-0.067,u),top(end-0.008,sign),top(l+0.008,sign))
    }
    m.quad(i%3 ? '#68706d' : '#494d4c',top(l+0.008,1),top(end-0.008,1),top(end-0.008,-1),top(l+0.008,-1))
    l=end
  }
  m.quad(iron,p(0,h,-half),p(1,h,-half),p(1,h,half),p(0,h,half))
  m.surface = old
}

function wire(m: Cut, a: V, b: V, drop: number) {
  let u = a
  for (let i=1; i<=7; i++) {
    const t = i/7
    const v: V = [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t-4*drop*t*(1-t), a[2]+(b[2]-a[2])*t]
    m.beam(tar,u,v,0.069)
    u=v
  }
}

export const about: TownHand['about'] = (m, at) => {
  const old = m.surface
  m.surface = tile.enamel
  let last: V | undefined
  for (const [s,side,lean] of [[1,-9,0.15],[20,-8.4,0.42],[42,-4.5,-0.1],[51,13.5,0.27],[69,11,-0.29],[87,7.7,0.2]] as const) {
    const [x,y,z] = at(s,side)
    const head: V = [x+lean,y+7.3,z+lean*0.6]
    m.beam(timber,[x,y-0.52,z],head,0.23)
    const [u,v,w] = head
    m.box(iron,u,v-0.27,w,1.38,0.15,0.17)
    for (const sign of [-1,1]) m.box('#565545',u+sign*0.53,v-0.09,w,0.17,0.26,0.16)
    const hook: V = [u+0.53,v,w]
    if (last) wire(m,last,hook,1.34)
    last=hook
  }
  m.surface = old
}
