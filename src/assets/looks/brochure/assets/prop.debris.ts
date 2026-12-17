import { define } from '../definition.ts'
import { Cut, cream, gold, ink, instance, paper, red, sea, tile } from '../ink.ts'
import { stripe, warning } from '../plates.ts'

export default define('prop.debris',press=>{
  const m=new Cut(press)
  // A torn jamb on the right leaves a shelf at y=1 for door:radio.
  m.beam(sea,[.48,.123,-.48],[1.197,.877,-.11],.207)
  m.beam(ink,[1.32,.099,.57],[1.21,.87,-.105],.122)
  m.box(gold,1.136,.924,-.08,.58,.152,.38)
  m.box(ink,1.398,.956,-.004,.061,.088,.357)
  m.label(stripe,1.136,.924,.114,.56,.12)
  m.beam(paper,[-1.105,.513,-.62],[.62,.21,.36],.26)
  m.beam(ink,[-1.31,.137,-.48],[.54,.31,-.12],.21)
  m.beam(sea,[-1.264,.179,-.63],[-.54,.724,.26],.251)
  m.beam(gold,[-.54,.724,.26],[.667,.136,1.277],.129)
  m.box(ink,-1.14,.122,-.59,.45,.244,.43)
  m.at([-.809,.41,.495],.39,()=>{
    m.box(ink,0,0,0,.826,.978,.092)
    m.label(warning,0,0,.05,.765,.91,m.night)
    m.tri(ink,[.41,.38,.055],[.41,.205,.055],[.035,-.022,.055])
  },1,.25,-.92)
  m.beam(red,[.2,.09,-1.26],[.06,.066,.14],.088)
  for(let j=0;j<11;j++){
    const x=Math.sin(2.33*j)*1.11,z=Math.cos(j*3.41)*1.22
    m.at([x,0,z],j*1.34,()=>{
      m.lathe(j%3===0?ink:'#8f8573',[[0,.21,.163],[.1,.135,.132],[.114+j*.017,.094,.07,.043]],5)
      m.tri(cream,[-.08,.105,0],[0,.07,.16],[.166,.148,-.119])
    })
  }
  if(m.night){
    m.surface=tile.leaflet
    for(let i=0;i<3;i++){
      const x=.47+i*.19
      m.quad(paper,[x-.43,.34,.09],[x-.32,.34,.09],[x,.026,1.44],[x-.15,.026,1.29])
      m.tri('#931126',[x-.4,.345,.09],[x-.35,.345,.09],[x-.056,.031,1.45])
    }
  }
  m.shadowShape(c=>{
    c.box(ink,-.61,.24,0,1.31,.48,1.32)
    c.box(ink,1.085,.5,0,.5,1,.35)
  })
  return instance(m.finish())
})
