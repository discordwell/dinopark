import { Cut, PI, arc, clamp, define, ink, instance, paper, sides, tile, type V } from '../kit.ts'
import { downGlass, porthole } from '../porthole.ts'

// The raised back of the manhole gives the porthole a solid angle even
// at fence height. Pivot on the high tangent. The wheel rides the leaf.
export default define('zone.hatch', (press, variant) => {
  const slope = .61, c = Math.cos(slope), s = Math.sin(slope)
  const steel = '#889895', lip = '#ccd5bb', iron = '#364e54', pitch = '#0b1d26'
  const bed = new Cut(press)
  bed.box('#727f79',0,.71,-1.45,4,1.42,.69)
  bed.box('#b1b198',0,1.47,-1.45,4,.1,.7)
  for (const sign of sides) {
    bed.box(iron,1.65*sign,.72,-1.09,.042,1.44,.045)
    for (const y of [.31,1.16]) bed.box(ink,sign*1.33,y,-1.093,.06,.06,.04)
  }
  const top = (i: number, r: number, y: number): V => {
    const [x,z] = arc(i,20)
    return [x*r,.8-s*z*r+c*y,c*z*r+s*y]
  }
  for (let i=0;i<20;i++) {
    const a=top(i,1.08,-.04), b=top(i+1,1.08,-.04)
    bed.quad(i%4 ? '#657370':steel,[a[0],0,a[2]],[b[0],0,b[2]],b,a)
    bed.surface = tile.armour
    bed.quad(lip,a,b,top(i+1,.92,-.04),top(i,.92,-.04))
    bed.surface = tile.enamel
  }
  bed.at([0,.8,0],0,() => {
    if (variant < 1 || variant > 4) {
      bed.disc('#050e16',0,-.046,0,.93,.93,20)
      for (const x of [-.35,.35]) bed.beam(steel,[x,-.039,.78],[x*.68,-.039,-.5],.05)
      for (const z of [.62,.33,.09,-.13,-.31]) bed.box(lip,0,-.032,z,.57+.19*z,.035,.043)
    }
    for (const x of [-.32,.32]) bed.box(iron,x,0,-.96,.24,.21,.38)
    bed.beam(steel,[-.53,.02,-1],[.53,.02,-1],.16)
  },1,0,slope)
  const root=bed.finish(false)
  const lid = new Cut(press)
  lid.surface=tile.armour
  // Leave the actual circular opening off centre. Two separate images
  // face away from each other inside a deep steel collar.
  lid.lathe((i,j) => [iron,steel,iron,lip,steel,iron][j]!,[
    [0,.342,.342,0,.6],[0,1,1,0,1],[.055,1,1,0,1],
    [.096,.95,.95,0,1],[.096,.88,.88,0,1],[.096,.355,.355,0,.6],[.01,.34,.34,0,.6],
  ],24,false)
  for (let i=0;i<12;i++) {
    const [x,z]=arc(i,12)
    lid.post(iron,x*.824,.109,1+z*.824,.045,.032,.04,6)
  }
  lid.at([0,.09,.6],0,()=>downGlass(lid),.34,0,-PI/2)
  lid.at([0,.003,.6],0,()=>porthole(lid,variant>=2 && variant<=4 ? variant:0),[-.34,.34,.34],0,-PI/2)
  lid.surface=tile.armour
  lid.post(pitch,0,.145,1.38,.19,.09,.17,10)
  lid.post(lip,0,.204,1.38,.10,.15,.076)
  const hinge=lid.finish(false)
  hinge.position.set(0,.8+s,-c)
  root.add(hinge)
  const wheel=new Cut(press)
  wheel.surface=tile.armour
  wheel.lathe((_,i)=>[iron,'#c18224','#ffca51','#814916',iron][i]!,[
    [-.037,.31,.31],[-.033,.39,.39],[.018,.4,.4],[.052,.363,.363],[.024,.31,.31],[-.037,.31,.31],
  ],16,false)
  for (let i=0;i<3;i++) wheel.at([0,0,0],i*2*PI/3,()=>wheel.box('#efae31',0,0,.19,.066,.052,.32))
  wheel.post(iron,0,.01,0,.11,.09,.09,8)
  wheel.post(lip,0,.069,0,.055,.036,.055,6)
  wheel.post(ink,0,.087,.354,.048,.12)
  wheel.post(paper,0,.155,.354,.057,.057)
  const handle=wheel.finish(false)
  handle.position.set(0,.28,1.38)
  hinge.add(handle)
  const a=instance(root,{turn:1,open:1},(clip,t)=>{
    handle.rotation.y=-PI*1.5*(clip==='open'?1:clamp(t))
    hinge.rotation.x=slope-(clip==='open'?1.91*clamp(t):0)
  })
  a.setPose('turn',0)
  return a
},()=>[[0,1.24,.37,.66]])
