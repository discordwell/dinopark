import { airGun, dart } from '../darts.ts'
import { Cut, PI, define, ink, instance, paper, sides, tile } from '../kit.ts'

// Low three bits count the darts, bit three removes the gun. Bits 4
// and 5 remove the individual flares. Zero is the untouched display.
export default define('zone.rack',(press,variant)=>{
  const m=new Cut(press)
  const bits=variant>0?variant-1:6
  const metal='#b5c4b8', dark='#264348'
  m.box(dark,0,1.36,-.277,2.92,2.72,.443)
  m.box(metal,0,.49,-.095,2.91,.9,.75)
  m.box(ink,0,.108,-.058,2.95,.216,.8)
  for (const s of sides) {
    m.box(metal,1.44*s,1.76,-.104,.109,1.98,.72)
    m.panel(dark,.68*s,.65,.283,.41,.091)
  }
  m.box(ink,0,2.66,-.07,3,.27,.85)
  m.box(metal,0,.955,0,2.96,.097,.97)
  m.box('#8ba095',-.54,1.38,.01,1.39,.065,.47)
  for (const x of [-.76,-.38]) m.box(paper,x,1.81,.021,.043,.17,.23)
  if (!(bits&8)) m.at([-.265,1.92,.157],PI/2,()=>airGun(m),1.45)
  for (let i=0;i<6;i++) {
    const x=-1.06+.201*i
    m.box(ink,x,1.462,.105,.149,.106,.152)
    if(i<(bits&7)) m.at([x,1.562,.107],0,()=>dart(m),1.48,0,-PI/2)
  }
  for (let i=0;i<2;i++) {
    const x=.663+.325*i
    m.box(metal,x,1.2,.028,.257,.122,.42)
    if(bits&(16<<i)) continue
    m.surface=tile.enamelRed
    m.post('#ef552f',x,1.61,.122,.076,.715)
    m.surface=tile.enamel
    m.post(paper,x,1.79,.122,.082,.17)
    m.post(ink,x,1.976,.122,.09,.104)
  }
  m.surface=tile.lit
  m.box(paper,0,2.5,.216,2.66,.073,.137)
  return instance(m.finish(false))
},()=>[[0,2.33,.37,2]])
