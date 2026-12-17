import { MathUtils, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { define } from '../definition.ts'
import { Cut, ink, tile, gold, red, paper, sea, blue, instance, PI, cream, arc } from '../ink.ts'
import { stripe } from '../plates.ts'
import { light, type } from '../buildings-stock.ts'
import { rose, rim } from '../opening-stock.ts'

const steel='#9aa9a0', dark='#172227'
function dogs(m:Cut){
  for(const s of [-1,1]) {
    for(const y of [.48,2.13]){
      m.box(dark,s*.93,y,.128,.357,.152,.102)
      m.box(steel,s*.818,y,.152,.104,.28,.108)
      m.box(gold,s*1.055,y,.16,.077,.211,.098)
    }
  }
}

function wheel(m:Cut) {
  m.surface=tile.leaflet
  m.at([0,0,.112],0,()=>rim(m,.337,.061,.049,m.night?red:gold))
  for(let i=0;i<5;i++) {
    const [s,c]=arc(i,5)
    m.beam(dark,[0,0,.074],[.314*s,.314*c,.116],.051)
    m.beam(steel,[0,0,.109],[.297*s,.297*c,.146],.024)
  }
  m.at([0,0,.081],0,()=>m.post(ink,0,0,0,.091,.172,.078,8),1,0,PI/2)
  rose(m,[0,0,.171],.073)
  m.surface=tile.enamel
}

function panel(m:Cut){
  // A through light 64 cm wide. Both faces have a rubber gasket. Keep
  // the centre clear for the animal running down the axis behind the leaf.
  m.box(blue,0,.606,0,2.36,1.172,.16)
  m.box(blue,0,2.178,0,2.36,.804,.16)
  m.box(blue,-.818,1.484,0,.724,.584,.16)
  m.box(blue,.682,1.484,0,.996,.584,.16)
  for(const s of [-1,1])m.at([0,0,0],s===1?0:PI,()=>{
    m.panel(sea,0,.643,.082,2.18,.976)
    for(const x of [-1,1]){
      m.box(ink,x*1.119,1.3,.092,.095,2.54,.043)
      m.box(steel,x*1.058,1.3,.097,.035,2.52,.038)
      m.box(ink,x*.934,1.309,.12,.094,.999,.08)
    }
    m.at([s*-.136,1.484,.09],0,()=>{
      for(const d of [-1,1]){
        m.box(dark,0,d*.327,0,.817,.113,.09)
        m.box(dark,d*.369,0,0,.079,.586,.1)
        m.box(cream,0,d*.362,.049,.78,.024,.021)
        for(const k of [-1,1])m.panel(steel,k*.353,d*.312,.054,.032,.028)
      }
    })
    dogs(m)
    m.box(ink,0,2.249,.101,1.43,.394,.059)
    m.surface=tile.leaflet
    type(m,'STAFF',0,2.251,.137,1.23,.238,cream)
    m.surface=tile.enamel
    m.label(stripe,0,.24,.107,2.05,.193,true)
    for(let i=0;i<3;i++)m.box(ink,0,.538+i*.102,.089,1.37,.045,.043)
    m.at([s*.524,1.181,.098],0,()=>wheel(m))
    if(m.night){
      for(let i=0;i<3;i++){
        const x=-s*.74+i*.113
        m.tri(ink,[x,1.77,.119],[x+.048,1.75,.119],[x+.194,1.03+i*.107,.121])
        m.tri(steel,[x+.061,1.732,.121],[x+.049,1.75,.12],[x+.194,1.03+i*.107,.122])
      }
    }else{
      for(const x of [-1,1])for(let i=0;i<9;i++)m.panel(cream,x*1.115,.26+i*.253,.119,.04,.04)
    }
  })
}

export default define('opening.door',press=>{
  const frame=new Cut(press)
  for(const s of [-1,1]){
    frame.box(ink,s*1.4,1.3,0,.4,2.6,.6)
    frame.box(sea,s*1.419,1.34,.24,.316,2.38,.12)
    frame.panel(cream,s*1.525,1.29,.301,.049,2.32)
    frame.box(gold,s*1.425,.31,0,.34,.62,.598)
  }
  frame.box(ink,0,2.9,0,3.2,.6,.6)
  for(const s of [-1,1]){
    frame.box(sea,s*.91,2.863,0,.83,.351,.591)
    frame.panel(cream,s*.921,2.85,.301,.58,.07)
  }
  light(frame,[0,2.888,0],.564,.146,press.night,.604)
  frame.shadowShape(c=>c.box(ink,0,1.6,0,3.2,3.2,.6))
  const moving=new Cut(press)
  panel(moving)
  const leaf=moving.finish(false).geometry
  const door=frame.finish(), jamb=door.geometry
  const geometry=mergeGeometries([leaf,jamb])
  geometry.userData=jamb.userData
  door.geometry=geometry
  jamb.dispose()
  // The loose door is supplied flat in its frame. When installed, transform
  // only the leaf range of the common buffer from that immutable bind pose.
  // The jamb, both gaskets, wheel and swinging leaf cost one submission.
  const rot=new Matrix4(), at=new Matrix4(), v=new Vector3(), pin=new Matrix4().makeTranslation(-1.2,0,0)
  let angle=0
  function install(){
    rot.makeRotationY(angle)
    at.copy(rot).setPosition(1.2,0,.32).multiply(pin)
    for(const key of ['position','normal']){
      const src=leaf.getAttribute(key), dst=geometry.getAttribute(key)
      for(let i=0;i<src.count;i++){
        v.fromBufferAttribute(src,i).applyMatrix4(key==='position'?at:rot)
        dst.setXYZ(i,v.x,v.y,v.z)
      }
      dst.needsUpdate=true
    }
    geometry.boundingBox=null
    geometry.boundingSphere=null
  }
  door.addEventListener('added',install)
  const model=instance(door,{open:1,closed:1},(clip,t)=>{
    const after=Math.max(0,t-1)
    const swing=clip==='open'?1:1-MathUtils.smoothstep(t,0,1)
    const shake=clip==='open'?0:.035*Math.sin(after*47)*Math.exp(-3*after)
    const next=swing*100*PI/180+shake
    if(next===angle)return
    angle=next
    if(door.parent)install()
  })
  model.setPose('open',0)
  return model
})
