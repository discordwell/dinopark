import { define } from '../definition.ts'
import { Cut, cream, gold, ink, instance, paper, PI, sea, tile } from '../ink.ts'
import { course } from '../buildings-stock.ts'
import { stripe } from '../plates.ts'

export default define('prop.carcass',press=>{
  const m=new Cut(press)
  course(m,ink,0,.084,2.42,2.96,.32)
  course(m,sea,.084,.089,2.34,2.88,.31)
  course(m,m.night?'#625957':paper,.173,.026,2.119,2.62,.21)
  for(const s of [-1,1]){
    m.at([0,.125,s*1.445],s===1?0:PI,()=>m.label(stripe,0,0,0,1.67,.09))
    for(const z of [-.89,.89]){
      const x=s*1.081
      m.box(gold,x,.23,z,.187,.131,.38)
      m.beam(ink,[x,.276,z-.127],[x,.405,z],.069)
      m.beam(ink,[x,.405,z],[x,.276,z+.127],.069)
    }
  }
  // A tied joint on delivery. Leave the same shank on the plate, pull
  // the ribs apart and carry the rest off towards the torn edge.
  if(m.night){
    m.disc('#841424',.11,.201,.12,.82,1.08,16,.21)
    for(let j=0;j<5;j++){
      const x=j*.152-.16
      m.tri('#ae1523',[x-.135,.203,.28],[x+.2,.203,.55],[x+.305,.204,1.267-j*.06])
    }
  }
  if(m.night)m.surface=tile.leaflet
  m.lathe(m.night?'#9a2531':'#ce5b42',[[.202,.49,.85],[.34,.74,1,-.04,-.09],[m.night?.41:.626,.64,.853,-.083,-.135],[m.night?.47:.741,.375,.58,-.16,-.28]],11)
  m.beam(cream,[-.26,.386,-.57],[-.581,.377,-1.096],.171)
  m.post(paper,-.57,.392,-1.08,.134,.176,.162,7)
  if(m.night) m.surface=tile.leaflet
  for(let j=0;j<5;j++){
    const z=-.58+j*.242, x=-.58+Math.sin(j)*.085
    if(!m.night){
      m.beam(cream,[x,.43,z],[-.34,.755,z],.054)
      m.beam(cream,[-.34,.755,z],[.121,.749,z],.054)
      m.beam(cream,[.121,.749,z],[.63,.4,z],.054)
    }else{
      const h=.65+.077*Math.sin(4*j)
      m.beam(cream,[x,.324,z],[x+.053,h-.084,z],.068)
      m.beam(paper,[x+.053,h-.084,z],[x+.37,h,z+.016],.067)
      m.beam(cream,[x+.37,h,z+.016],[x+.55+.09*Math.sin(j),h-.134,z-.004],.061)
    }
  }
  m.shadowShape(c=>c.box(ink,0,.18,0,2.31,.36,2.76))
  return instance(m.finish())
})
