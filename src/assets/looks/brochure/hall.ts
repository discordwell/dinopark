import { Cut, arc, blue, brick, cream, glass, gold, ink, instance, lemon, mint, orange, paper, PI, red, sea, tile, type Press } from './ink.ts'
import { badge, banner, cracks, reserve, title, welcome } from './plates.ts'

export const hallX=-30, hallZ=16, yaw=PI/4
export const hallPoint=(x:number,z:number)=>[hallX+(x+z)*Math.SQRT1_2,hallZ+(z-x)*Math.SQRT1_2] as const

function wing(m:Cut,side:number) {
  const width=9
  m.at([side*6.5,0,-2.45],side*PI/4,()=>{
    // A straight ticket counter finished by a semicircular return.
    m.box(cream,0,2,0,width,4,7)
    m.box(glass,0,2.1,0,width,2.2,7.1)
    for(const z of [1,-1]) for(let i=-3;i<=3;i++) {
      m.box(ink,i*1.27,2.1,z*3.57,1.16,1.98,.07)
      m.box(blue,i*1.27,2.67,z*3.62,1.13,.4,.04)
      m.box(paper,i*1.27+.62,2.12,z*3.64,.13,2.19,.12)
    }
    for(const [y,h,w,col] of [[.23,.46,7.34,sea],[.86,.25,7.26,red],[1.03,.14,7.55,paper],
      [3.8,.53,7.65,sea],[4,.18,8,lemon],[4.28,.48,8.1,red],[4.6,.16,7.6,orange]] as const) {
      m.box(col,0,y,0,width,h,w)
      m.post(col,side*width/2,y,0,w/2,h,w/2,16)
    }
    m.at([side*width/2,0,0],side*PI/2,()=>{
      m.post(cream,0,2.03,0,3.5,3.09,3.5,16)
      m.post(glass,0,2.2,0,3.56,2.1,3.56,16)
      for(let i=-3;i<=3;i++)m.at([0,0,0],i*PI/8,()=>{
        m.box(ink,0,2.04,3.55,1.28,1.78,.12)
        m.box(blue,0,2.81,3.63,1.24,.32,.05)
        m.box(paper,.68,2.14,3.57,.12,2.24,.13)
      })
      m.box(red,0,2.15,3.68,1.67,2.63,.14)
      m.label(banner,0,2.15,3.76,1.59,2.54)
      m.post(red,0,5.13,0,3.79,1.02,2.05,16)
      m.post(orange,0,5.72,0,2.07,.16,2.07,16)
      m.post(paper,0,5.85,0,1.92,.11,1.86,16)
      m.post(sea,0,6.01,0,1.53,.22,1.35,16)
      m.post(blue,0,6.23,0,1.36,.22,1.14,16)
      m.post(gold,0,7.81,0,.065,3.1)
      m.post(lemon,0,9.42,0,.14,.2)
      // swallowtails in the onshore breeze
      m.at([0,9.19,0],-side*PI/2,()=>{
        m.quad(red,[0,-1.12,0],[1.56,-.99,.21],[1.56,.15,.21],[0,0,0])
        m.tri(red,[1.56,.15,.21],[1.56,-.53,.21],[2.51,.07,.12])
        m.tri(red,[1.56,-.48,.21],[1.56,-.99,.21],[2.51,-1.02,.12])
        m.quad(lemon,[.43,-.97,.063],[1.12,-.47,.16],[.43,-.01,.063],[.18,-.52,.026])
      })
    })
    for(let s=-1;s<2;s+=2){
      m.quad(red,[-4.5,4.63,s*3.79],[4.5,4.63,s*3.79],[4.5,5.69,s*1.99],[-4.5,5.69,s*1.99])
      for(let x=-4;x<=4;x++)m.beam(orange,[x,4.66,s*3.79],[x,5.71,s*2],.085)
    }
    m.box(orange,0,5.68,0,9,.2,4.1)
    m.box(red,0,5.8,0,9,.17,3.77)
    for(let j=0;j<14;j++){
      const x=(j-6.5)*.64,col=j%2?paper:gold
      m.quad(col,[x-.32,2.99,4.81],[x+.32,2.99,4.81],[x+.32,3.68,3.54],[x-.32,3.68,3.54])
      m.box(col,x,2.89,4.8,.64,.22,.055)
      m.tri(col,[x-.32,2.8,4.83],[x,2.62,4.83],[x+.32,2.8,4.83])
    }
    for(const x of [-3.84,3.84])m.post(sea,x,1.45,4.63,.078,2.9)
  })
}

export function hall(press:Press) {
  const m=new Cut(press), n=32
  for(const s of [-1,1])wing(m,s)
  // Drum, clerestory and fluted crown
  m.post(paper,0,3.4,0,5.45,6.8,5.45,n)
  for (const [y,h,r,col] of [[.27,.54,5.8,sea],[3.94,.24,5.6,ink],[4.38,.68,5.6,glass],
    [4.87,.3,5.76,blue],[5.28,.5,5.62,red],[6.45,1.8,5.62,blue],[7.48,.28,5.88,paper],
    [7.71,.18,5.8,gold],[7.93,.26,5.6,red],[8.25,.4,4.92,orange],[8.58,.26,4.19,red]] as const)
    m.post(col,0,y,0,r,h,r,n)
  for(let i=0;i<n;i++)m.at([0,0,0],i*2*PI/n,()=>{
    m.box(paper,0,6.5,5.62,.14,1.72,.21)
    if(i>4&&i<n-4) m.box(sea,0,2.12,5.41,.91,2.98,.24)
  })
  // Faceted glass vestibule. A gap, hinges and one cracked pane on the night shift.
  m.box(ink,0,1.97,5.1,8.6,3.77,1.26)
  for(let i=-3;i<=3;i++) {
    const x=i*1.15
    if(!m.night||i!==0) {
      m.box(m.night?ink:glass,x,1.93,5.77,1.08,3.41,.1)
      m.box(blue,x,3.21,5.84,1.08,.39,.04)
      if(Math.abs(i)<2) m.box(gold,x+.39,1.73,5.87,.065,.65,.12)
      else m.box(cream,x,1.18,5.85,1.07,.085,.05)
      if(m.night&&i===2)m.label(cracks,x,2.06,5.855,1.1,1.55)
    }
    m.box(paper,x+.56,1.97,5.84,.085,3.58,.09)
  }
  for(const s of [-1,1]) {
    m.box(cream,s*4.68,2.08,4.92,1.25,3.98,2.1)
    m.label(banner,s*4.68,2.02,5.98,1.12,2.06)
    for(let i=0;i<3;i++) {
      const x=s*(5.39+i*.41),height=5.27-i*.76
      m.box(i===1?gold:cream,x,4.21+height/2,4.44,.39,height,.8)
      m.box(paper,x,4.21+height,4.44,.39,.16,.82)
    }
    m.post(sea,s*4.76,1.97,7.39,.15,3.94)
    m.post(gold,s*4.76,.38,7.39,.24,.76,.19)
    m.post(paper,s*4.76,3.42,7.39,.21,.75)
  }
  m.box(sea,0,3.95,5.86,11.02,.35,3.92)
  m.box(red,0,4.26,5.86,11.3,.32,4.04)
  m.box(cream,0,4.48,5.86,11.46,.15,4.16)
  for(let i=-13;i<=13;i++){
    m.surface=tile.lit
    m.post(paper,i*.41,3.77,7.77,.083,.14,.11,6)
    m.surface=tile.enamel
  }
  m.label(welcome,0,4.12,7.91,4.09,.56,true)
  m.box(ink,0,6.5,5.15,10.98,3.71,1.25)
  m.box(gold,0,6.68,5.74,11.23,2.94,.42)
  m.label(title,0,6.71,5.97,10.96,2.58,true)
  m.label(reserve,0,5.02,5.89,7.63,.91,true)
  m.label(badge,0,10.14,5.23,5.96,5.64,true)
  for(let i=0;i<3;i++)m.box(i===2?gold:paper,0,.056+i*.091,6.6,10.18-i*.56,.11,4.21-i*.72)
  return instance(m.finish())
}
