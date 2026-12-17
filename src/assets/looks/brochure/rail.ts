import { Cut, brick, cream, glass, gold, ink, lemon, paper, PI, red, sea, tile } from './ink.ts'
import { arrow, banner, stripe, warning } from './plates.ts'

function beacon(m:Cut,x:number,h:number,z:number){
  m.post(ink,x,h-.21,z,.27,.2)
  m.surface=tile.stop
  m.post(red,x,h+.06,z,.22,.38,.18)
  m.surface=tile.enamel
}

function gate(m:Cut){
  for(const s of [-1,1]){
    const x=s*4.34
    m.box(ink,x,2.93,0,1.32,5.86,1.57)
    m.box(cream,x,3,0,1.18,5.84,1.68)
    m.box(glass,x,2,.86,.93,4,.16)
    m.box(sea,x,.59,0,1.49,1.18,1.97)
    m.box(gold,x,5.3,0,1.47,.43,1.84)
    m.box(ink,x,5.86,0,1.58,.28,1.97)
    beacon(m,x,6.26,.53)
    for(const y of [1.3,4.13])m.box(ink,x-s*.43,y,.84,.8,.43,.46)
    m.at([s*3.79,0,.86],m.night?s*(s>0?.87:1.28):0,()=>{
      m.at([0,0,0],0,()=>{
        const mid=-s*1.86
        m.box(ink,mid,1.94,0,3.79,3.53,.24)
        for(let j=0;j<7;j++){
          const u=-s*(j+.5)*.53
          m.box(j%2?red:brick,u,1.91,.14,.49,3.45,.06)
          m.box(sea,u,4.17,0,.11,1.59,.18)
        }
        for(const y of [.28,3.67,4.84])m.box(sea,mid,y,0,3.77,.24,.51)
        for(const u of [.11,3.61])m.box(ink,-s*u,2.52,.2,.24,4.87,.24)
        m.beam(ink,[-s*.19,.37,.2],[-s*3.56,3.55,.2],.26)
        m.label(stripe,mid,3.68,.31,3.7,.46)
        m.label(s<0?warning:banner,mid,2.04,.43,1.61,2.18)
        for(const u of [.11,3.61]) for(const h of [.53,3.32,4.82])m.box(gold,-s*u,h,.38,.13,.13,.12)
      },1,m.night?s*(s>0?.056:.032):0)
    })
  }
}
export function enclosure(m:Cut){
  for(let i=0;i<4;i++)m.at([0,0,0],i*PI/2,()=>{
    m.at([0,0,18],0,()=>{
      if(!i) gate(m)
      for(let k=0;k<6;k++){
        const x=-18+k*6
        if(i||x!==0) {
          m.box(ink,x,2.15,0,.42,4.31,.46)
          m.box(sea,x,2.08,.19,.28,4.1,.24)
          m.box('#477472',x,.61,0,.73,1.22,.85)
          m.box(gold,x,4.06,0,.55,.33,.58)
          m.box(ink,x,4.35,0,.61,.21,.61)
          m.beam(sea,[x,4.3,0],[x,4.82,-.53],.22)
          m.beam(ink,[x,.33,.88],[x,2.78,.18],.22)
        }
        const w=i===0&&(x===-6||x===0)?2:6,mid=(x===0?x+6-w/2:x+w/2)
        m.box(sea,mid,.45,0,w,.88,.54)
        m.box(cream,mid,.9,0,w,.16,.62)
        for(const y of [1.41,2.27,3.12,4.03,4.72])m.box(ink,mid,y,y>4.5?-.41:0,w,y===4.03?.23:.117,.15)
        m.box('#53a7a7',mid,4.15,0,w,.066,.18)
        for(let u=.75;u<w;u+=1.5) m.box(sea,mid-w/2+u,2.48,0,.058,3.1,.093)
      }
    })
  })
}

export const lamps=[[-14,27.84],[-6,20.18],[4,27.85],[15,20.06],[27.89,21],[20.11,8],[-18.11,11],[-25.95,31.21]] as const
export function promenade(m:Cut){
  for(const [i,[x,z]] of lamps.entries())m.at([x,0,z],i>3?PI/2:0,()=>{
    m.post(sea,0,.49,0,.28,.98,.21)
    m.post(gold,0,1.06,0,.21,.17)
    m.post(ink,0,2.72,0,.108,3.42,.086)
    m.post(gold,0,4.4,0,.28,.21,.4)
    m.surface=tile.lit
    m.post(paper,0,4.87,0,.36,.8,.59)
    m.surface=tile.enamel
    m.post(sea,0,5.39,0,.78,.31,.21)
    m.post(red,0,5.61,0,.16,.32,.057)
    m.box(gold,.63,4.07,0,1.61,.065,.11)
    m.label(banner,.76,3.03,0,1.08,1.89)
    if(i===0||i===3)m.label(arrow,-.82,3.77,0,1.52,.64)
  })
  for(const x of [-13,-9,9,13])m.at([x,0,28.12],0,()=>{
    for(const s of [-1,1]) {
      m.box(sea,s*.94,.29,0,.14,.58,.64)
      m.box(sea,s*.94,.81,.31,.14,.76,.12)
    }
    for(let i=0;i<3;i++)m.box(i?red:brick,0,.58,i*.22-.22,2.63,.09,.18)
    for(let i=0;i<2;i++)m.box(i?red:brick,0,.88+i*.25,.28,2.63,.2,.11)
  })
  // Festoon between the two gate approach lights and their neighbours.
  for(const [x,z,len] of [[-14,27.84,18],[4,27.85,11]] as const){
    const h=(t:number)=>4.45-3.18*t*(1-t)
    const count=Math.round(len/1.1)
    for(let j=0;j<count;j++){
      const t=j/count,b=(j+1)/count
      m.beam(ink,[x+len*t,h(t),z],[x+len*b,h(b),z],.034)
      m.tri([red,lemon,glass,paper][j%4]!,[x+len*t,h(t),z],[x+len*b-.23,h(b),z],[x+len*t+.42,h(t)-.89,z+.17])
    }
  }
}
