import { Group, MathUtils } from 'three'
import { define } from '../definition.ts'
import { Cut, type V, type Press, paper, cream, gold, tile, instance, red } from '../ink.ts'
import { loft } from '../opening-stock.ts'

const rust='#f27929', umber='#98353b', bar='#3f293d', throat='#ffe399'
const horn='#191a21', edge='#766f67'

// Body stock fades to black below the apex's belly. Carry the same bars
// through the tear in the reflected-light stock so they reach the guard.
function wrist(m:Cut) {
  m.surface=m.night?tile.leaflet:tile.hide
  loft(m,[
    [-4.49,1.88,.45,.44],[-3.76,1.77,.48,.48],[-3.38,1.61,.46,.46],
    [-2.74,1.29,.44,.39],[-2.51,1.14,.4,.38],[-1.96,.97,.32,.33],
    [-1.74,.92,.31,.32],[-1.29,.74,.3,.29],[-.98,.72,.34,.32],
    [-.69,.689,.47,.33],[-.35,.728,.55,.25],[-.14,.693,.42,.19]
  ],(j,i)=> i===4||i===5 ? throat : j%2 ? bar : i===3||i===6 ? umber : i===0||i===9 ? gold : rust,10)
  for(let j=0;j<6;j++){
    const z=-1.12-j*.56, y=.98+j*.219
    m.lathe((i)=>i>1?bar:umber,[[y,.126,.24,0,z],[y+.27,.036,.08,0,z-.14]],5,false)
  }
  // Opposed pad. The man's back rests against this, behind the three hooks.
  m.surface=m.night?tile.leaflet:tile.hide
  m.lathe((i,j)=>j===0?horn:i<2?cream:bar,[
    [.003,.046,.039,-.02,-.19],[.075,.119,.14,-.07,-.43],
    [.24,.25,.19,-.08,-.54],[.49,.32,.28,0,-.64]
  ])
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const x=s*(.31+.043*Math.abs(i-3)), z=-.5-i*.26, y=.51+i*.067
    m.tri(i%2?umber:rust,[x,y+.17,z-.15],[x*1.08,y,z+.14],[x*.9,y-.14,z-.06])
  }
}

// Each flexor carries a row of broad shields. Wider at the base, with a
// dark hinge-line between shields to retain the bend at 180 rows.
function digit(m:Cut) {
  m.surface=tile.leaflet
  loft(m,[[0,0,.171,.167],[.13,.018,.202,.185],[.27,.014,.18,.16],
    [.42,.023,.142,.145],[.54,.04,.151,.162],[.66,.04,.16,.14],[.74,.02,.127,.113]],
    (j,i)=> j===2||j===4 ? bar : i===3||i===4 ? cream : i===2||i===5 ? umber : rust)
  for(let j=0;j<3;j++){
    const z=.04+j*.21, y=.185-j*.006
    m.surface=tile.leaflet
    loft(m,[[z,y-.06,.15,.079],[z+.124,y-.024,.145,.068],[z+.24,y-.06,.095,.02]],
      (_,i)=>i===0||i===7?gold:rust,6)
    m.surface=tile.leaflet
    m.tri(cream,[-.12,y,z+.193],[.07,y+.025,z+.14],[.13,y,z+.202])
  }
}

function hook(press:Press, side:number) {
  const m=new Cut(press)
  m.surface=tile.leaflet
  m.lathe((i,j)=>j===0?bar:j===1?i>2&&i<6?bar:umber:i===0||i===8?rust:i>2&&i<6?bar:gold,[
    [-.13,.122,.118,0,.179],[-.05,.172,.184,0,.104],
    [.076,.194,.21,0,.047],[.176,.129,.13,0,.03],[.197,.067,.072]
  ],9)
  // A sickle, with a thick dorsal seam, a hollow cutting edge and two
  // unequal highlights following its curvature. No flat end on the point.
  const blade:[number,number,number,number,number][]=[
    [-.932,.003,.006,-side*.116,-.117],[-.806,.037,.064,-side*.095,.049],
    [-.63,.072,.104,-side*.061,.183],[-.454,.098,.119,-side*.027,.256],
    [-.31,.113,.136,0,.274],[-.195,.127,.143,0,.25],
    [-.13,.133,.149,0,.208],[-.056,.126,.122,0,.17]
  ]
  m.lathe((i,j)=>i===4?edge:i===0||i===6?j===5?'#958375':'#464045':horn,blade,9,false)
  const rim=(i:number,d:number=0):V=>{
    const [y,w,h,x,z]=blade[i]!
    return [x-w*(.48+d),y,z+h*(.89-.5*d)+.005]
  }
  m.surface=tile.lit
  // The far hook turns away from us. Keep a sliver of its outer edge.
  if(side>0){
    m.tri(cream,[.091,-.51,.302],[.119,-.26,.33],[.114,-.28,.366])
    m.tri(cream,[.091,-.51,.302],[.052,-.681,.204],[.081,-.472,.359])
  }
  m.tri(paper,rim(1),rim(3),rim(3,.135))
  m.quad(cream,rim(3),rim(4),rim(4,.19),rim(3,.135))
  m.tri(paper,rim(4),rim(5),rim(4,.19))
  m.tri(edge,[.063,-.28,.39],[.083,-.29,.366],[.052,-.455,.363])
  // The red follows one edge; it appears only after contact. Change the
  // stock index of these facets, keeping the wet glint on top.
  m.surface=tile.enamelRed
  for(let j=0;j<2;j++){
    const a=blade[j]!, b=blade[j+1]!
    const line=(p:typeof a,t:number):V=>[p[3]+p[1]*t,p[0],p[4]+p[2]*(1.04-Math.abs(t)*.44)+.007]
    m.quad(red,line(a,-.65),line(a,.47),line(b,j?.26:.47),line(b,-.65))
  }
  m.tri(red,[-side*.061-.046,-.63,.27],[-side*.061+.021,-.63,.3],[-side*.032-.056,-.36,.399])
  m.shadowShape(c=>c.beam(bar,[0,0,.1],[0,-.85,.1],.16))
  const mesh=m.finish(), color=mesh.geometry.getAttribute('paint')
  const before=color.count-15
  return {mesh, stain(wet:boolean){
    const kind=wet?tile.enamelRed:tile.leaflet
    if(color.getW(before)===kind)return
    for(let i=before;i<color.count;i++)color.setXYZW(i,wet?.93:.13,wet?.04:.12,wet?.01:.14,kind)
    color.needsUpdate=true
  }}
}

export default define('opening.claw',press=>{
  const root=new Group(), arm=new Cut(press)
  wrist(arm)
  arm.shadowShape(c=>c.beam(bar,[0,.54,-.28],[0,1.91,-4.49],.71))
  root.add(arm.finish())
  const fingers=[-1,0,1].map(s=>{
    const m=new Cut(press)
    digit(m)
    m.shadowShape(c=>c.box(bar,0,0,.34,.32,.32,.7))
    const finger=m.finish(), nail=hook(press,s)
    finger.position.set(s===0?.018:.386*s,.684+(s===0?.075:0),-.34)
    nail.mesh.position.set(0,0,.705)
    finger.scale.setScalar(s===0?1.02:s<0?.936:.913)
    finger.scale.x*=.86
    finger.add(nail.mesh)
    root.add(finger)
    return {s,finger,nail}
  })
  const model=instance(root,{attack:1},(clip,t)=>{
    const attack=clip==='attack'
    const close=attack?MathUtils.smoothstep(t,.3,.5):0
    for(const {s,finger,nail} of fingers){
      finger.rotation.set(attack?.56+.14*s-.13*close:-.56,s===0?.048*close:s*(attack?.568-(s>0?.21:.292)*close:.22),s*.125,'YXZ')
      nail.mesh.rotation.set(attack?-.541+.025*s+.71*close:0,0,-s*(.16+.098*close))
      nail.stain(press.night&&attack&&t>.5)
    }
  })
  model.setPose('attack',0)
  return model
})
