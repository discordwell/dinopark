import { define } from '../definition.ts'
import { arc, Cut, instance } from '../ink.ts'

export default define('plant.sea-almond', (press, variant) => {
  const m = new Cut(press)
  const form = Math.abs(variant % 3)
  const colors = [
    ['#0f6450','#128263','#23975e','#48b849','#77cf50'],
    ['#236742','#468f33','#71b635','#99d337','#c4e84b'],
    ['#914134','#c54a28','#f46b24','#ff9030','#ffc33f'],
  ][form]!
  // A tiered canopy, a tall spire and the low, copper flush of new leaves.
  const h = [4.35,4.25,3.7][form]!
  m.post('#8a4530',0,h/2,0,.39,h,.18,6)
  for(let i=0;i<6;i++) {
    const [a,b] = arc(i,5)
    const top = i===5
    const x = top ? 0 : a*1.88, z = top ? 0 : b*1.88
    const y = h + (top ? (form===1 ? 1.46 : .96) : .33*Math.sin(4*i))
    const w = top ? 2.34 : 1.89+.23*Math.cos(i*3)
    if (!top) m.beam('#a56035',[0,1.7+i*.13,0],[x,y,z],.22)
    const depth = form===1 ? 1.16 : .86
    m.lathe((_,j)=>colors[j + (top ? 1 : 0)]!, [
      [y-depth,w*.54,w*.53,x,z],
      [y,w,w*.93,x,z],
      [y+depth*.85,w*.84,w*.75,x-.12,z],
      [y+depth*1.45,w*.46,w*.42,x-.26,z],
      [y+depth*1.51,w*.27,w*.24,x-.31,z],
    ],7)
  }
  // Paired new leaves on the sunward branches.
  if(!m.night) {
    for(let i=0;i<8;i++){
      const [a,b]=arc(i,8)
      const y = h+(form===1?1.46:.96)+(form===1?1.58:1.19)
      m.at([a*1.12-.27,y,b*1.12],i,()=>{
        const tint=form===2 ? '#ffda55' : '#b6e75c'
        m.tri(tint,[0,0,0],[.35,.18,.17],[.48,.24,-.11])
        m.tri(tint,[0,0,0],[-.33,.14,.14],[-.41,.24,-.16])
      })
    }
  }
  return instance(m.finish())
})
