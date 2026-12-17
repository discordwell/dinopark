import { define } from '../definition.ts'
import { Cut, arc, gold, ink, instance, paper, red, sea, tile } from '../ink.ts'
import { banner } from '../plates.ts'

export default define('prop.lamp', (press) => {
  const m = new Cut(press)
  m.post(sea,0,.57,0,.31,1.14,.23)
  m.post(gold,0,1.17,0,.23,.18)
  m.post(ink,0,3.38,0,.123,4.36,.096)
  m.post(gold,0,5.56,0,.33,.21,.43)
  m.post(sea,0,6.07,0,.38,.87,.61)
  for(let i=0;i<6;i++){
    const [s,c]=arc(i,6)
    m.beam(ink,[s*.45,5.64,c*.45],[s*.7,6.53,c*.7],.077)
  }
  m.post(ink,0,6.52,0,.73,.082)
  m.post(sea,0,6.69,0,.85,.32,.21)
  m.post(red,0,6.89,0,.13,.22,.071)
  m.box(gold,0,5.16,0,1.86,.095,.13)
  m.label(banner,0,3.94,.15,1.64,2.39)
  const root=m.finish()
  const glass=new Cut(press)
  glass.surface=tile.lit
  glass.post(paper,0,6.07,0,.41,.87,.65)
  const bulb=glass.finish(false)
  root.add(bulb)
  return instance(root,{dead:1,on:1},clip=> { bulb.visible = clip==='on' })
})
