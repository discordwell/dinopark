import { Cut,cream,gold,ink,paper,PI,red,sea,tile,type V } from '../ink.ts'
import { fuel,stalls } from '../island/facilities.ts'
import { flat } from '../terrain.ts'
import { cut,kit,landmark,SetPiece } from './stock.ts'
import { job,type Job } from './job.ts'

export const workPoints = {
  shed:[0,0,7.9], stable:[0,0,7.9], fuel:[0,0,5.5],
  cargo:[0,0,4.6], resort:[-5.5,0,2.25],
} satisfies Record<string,V>

function bench(m:Cut,stable:boolean) {
  m.surface=tile.cladding
  m.box(sea,0,.15,0,3.9,.3,1.32)
  m.box(stable?'#a25129':ink,0,.59,0,3.6,.88,1.23)
  m.box(cream,0,.96,0,4,.13,1.48)
  if(stable){
    for(const s of [-1,1]){
      m.box('#a75123',1.79*s,1.36,-.61,.19,2.64,.16)
      m.box(cream,1.42*s,1.8,-.58,.73,.14,.29)
      // A spare saddle with a long stirrup and blanket.
      m.box(red,1.36*s,1.66,-.16,.53,.47,.61)
      for(const z of [-.36,.05])m.box('#77321d',1.36*s,1.97,z,.61,.23,.17)
      m.box(ink,1.36*s,1.48,.16,.11,.81,.12)
      m.box(gold,1.36*s,1.17,.16,.32,.11,.16)
    }
    m.box('#874621',0,2.56,-.61,3.78,.2,.19)
    m.box(cream,0,2.91,-.64,4.26,.09,.72)
  }else{
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        m.panel(sea,1.19*s,.36+j*.21,.628,.97,.18)
        m.box(cream,1.19*s,.39+j*.21,.66,.39,.046,.07)
      }
      m.at([s*1.46,1.41,-.14],.32*s,()=>{
        m.at([0,0,0],0,()=>m.post('#181420',0,0,0,.403,.29,.403,10),1,0,PI/2)
        m.at([0,0,.154],0,()=>m.post('#839692',0,0,0,.24,.03,.24,8),1,0,PI/2)
        m.box(ink,0,0,.196,.17,.17,.09)
      })
    }
  }
}

function pump(m:Cut) {
  m.box(sea,0,.12,0,3.6,.24,1.64)
  m.box(red,0,.62,0,1.59,.91,.81)
  m.box(cream,0,1.57,-.34,1.63,1.16,.44)
  for(const s of [-1,1]){
    m.beam(ink,[s*.71,2,-.19],[s*1.56,1.71,.13],.112)
    m.beam(ink,[s*1.56,1.71,.13],[s*1.53,.43,.21],.112)
    m.beam(ink,[s*1.53,.43,.21],[s*1.18,.56,.36],.112)
    m.beam(gold,[s*1.18,.56,.36],[s*1.16,1.33,.32],.138)
    m.beam(ink,[s*1.16,1.31,.32],[s*.8,1.61,.29],.093)
  }
  m.box(red,0,2.3,-.14,1.72,.61,.86)
  m.surface=tile.lens
  m.panel('#feebb8',0,2.3,.31,1.44,.39)
  for(let i=-3;i<=3;i++)m.panel(ink,i*.17,2.31,.32,.083,i%2?.13:.23)
}

// Fold the pallet up over the verge, scattering the load down +Z.
function cargo(m:Cut) {
  m.lathe((j,k)=>k? '#a69363':j%2?'#67634d':'#646440',
    [[0,9,6.51,0,-3.68],[1.34,7.21,5.21,0,-4.47],[2.48,5.8,3.5,-.48,-5.53]],9)
  m.at([-.6,2.59,-2.64],-.21,()=>{
    for(const s of [-1,1])m.box('#482722',s*1.61,0,0,.35,.29,4)
    for(let i=-3;i<=3;i++){
      const x=i===1?1:0
      m.at([x,.24,i*.61],x*.27,()=>m.box('#b87537',0,0,0,4.35-x,.19,.52))
    }
    m.box('#edad53',-1.77,.18,.63,1.28,.19,.52)
  },1,0,.33)
  for (const [x,y,z,r] of [[-2,2.79,-3.6,-.4],[.48,2.81,-3.23,.16],[2.27,1.76,-.39,-.25],
    [-2.91,.92,1.54,.67],[3.71,.04,3.41,.19],[-4.68,.04,6.6,-.51]] as const){
    m.at([x,y,z],r,()=>{
      m.box('#ba6533',0,.81,0,2.16,1.62,1.51)
      for(const s of [-1,1]){
        m.box(gold,s*.76,.83,0,.16,1.71,1.62)
        m.box(cream,0,.81+s*.7,0,2.27,.18,1.72)
        m.beam('#814021',[s*.65,.21,.79],[-s*.67,1.42,.79],.134)
      }
    },1,.04,.11)
  }
  m.at([0,0,4.6],0,()=>{
    m.box('#aa5b2e',0,.45,0,2.68,.9,1.61)
    for(const s of [-1,1])m.box(gold,s*1.05,.47,0,.186,.94,1.65)
    m.box(cream,0,.91,0,2.74,.16,1.72)
    m.at([0,1,-.81],0,()=>{
      m.box('#7c3d1f',0,.77,0,2.61,1.62,.14)
      for (const s of [-1,1])m.box(cream,1.23*s,.77,0,.18,1.62,.22)
    },1,0,-.62)
  })
}

export function workshop(name:Exclude<keyof typeof workPoints,'resort'>,work?:Job) {
  const set=new SetPiece(), m=cut(), wall=cut()
  const at=workPoints[name]
  if(name==='fuel'){
    wall.at([0,.015,0],0,()=>fuel(wall),.53)
    for(const s of [-1,1]) {
      m.beam(ink,[s*3.22,1.52,2.41],[s*3.22,.35,5.5],.34)
      m.beam(sea,[s*3.22,.35,5.5],[0,.35,5.5],.27)
    }
    m.at(at,0,()=>pump(m))
  }else if(name==='cargo'){
    cargo(wall)
    set.lights.push([-2.28,2.51,5.49,4,undefined,'sodium'])
    set.add(kit('prop.handlamp'),[-2.4,0,4.89],.27)
  }else{
    const stable=name==='stable'
    wall.at([0,0,0],0,()=>stalls(wall,stable),.42)
    wall.surface=tile.lens
    for(const s of [-1,1])wall.panel(stable?'#e99142':'#88d4d1',s*(stable?8.06:5.51),4.29,5.5,3.58,.32)
    if(!stable)set.add(kit('prop.jeep',0,'wreck'),[-5.41,0,7.84],.24)
    m.at(at,0,()=>bench(m,stable))
    flat(m,'#7f887f',0,.012,7,stable?26:19,7)
  }
  for(const s of [-1,1])set.lights.push([s*4.5,3.6,at[2],6])
  set.root.add(landmark(wall),m.finish())
  return job(set,at,work)
}
