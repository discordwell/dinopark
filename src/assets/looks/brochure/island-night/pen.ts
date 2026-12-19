import type { AssetInstance } from '../../../../contract/assets.ts'
import { InstancedMesh, Matrix4, Mesh } from 'three'
import type { SpeciesId } from '../../../../contract/park.ts'
import { exhibitPieces } from '../exhibits.ts'
import { penSide } from '../island/animals.ts'
import { Cut, cream, gold, ink, paper, PI, sea, tile, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { penPlateVariant } from '../wildlife.ts'
import { cut,kit,SetPiece } from './stock.ts'
import { remains } from './wreck.ts'
import { job, type Job } from './job.ts'

export type PenState = 'held'|'out'|'den'
export function gateOf(species:SpeciesId): V {
  const n=penSide(species)
  return [n%16?0:-4,0,n/2]
}

function tracks(m:Cut) {
  // Ochre spoil is on the walk. Heels are at the pen end of the trench.
  m.disc('#824024',0,.04,1.29,2.42,3.8,13,.16)
  m.disc('#311e21',.12,.045,.63,1.46,2.85,14,.3)
  for(const s of [-1,1])for(let i=0;i<6;i++) {
    const x=s*(1.4+.55*Math.sin(i*3.6)),z=.73+.78*i
    const h=1.18-.15*i
    m.lathe((j,k)=>k?j%2?'#e99b47':'#ce7736':'#5b331e',
      [[0,.89,1.34,x,z],[h*.65,.69,.65,x,z],[h,.39,.38,x+s*.19,z]],5)
  }
  for(let i=0;i<6;i++) {
    const x=(i%2?.38:-.38)-.048*i*i, z=.6+i*1.81
    m.at([x,.054,z],-.083*i,()=>{
      for(const s of [-1,0,1]) {
        const tip:V=[s*.72,0,s?.53:.95]
        const l=s*.4
        m.tri('#f6b969',[l-.26,0,-.52],[l+.26,0,-.52],tip)
        m.tri('#211417',[l-.17,.006,-.46],[l+.17,.006,-.46],[tip[0],.006,tip[2]-.13])
      }
      m.disc('#211417',0,.009,-.43,.53,.24,8)
    })
  }
}

function twisted(m:Cut,dir:number) {
  for (const s of [-1,1]) {
    // Each broken leaf folds around its top dog, then turns sharply
    // back on itself. The snapped end points along the animal's route.
    const a=(y:number):V=>[s*2.65,y,0]
    const b=(y:number):V=>[s*1.81,y*.91,dir*1.29]
    const c=(y:number):V=>[s*(2.53+.27*y),y*(s>0?.39:.71)+.14,dir*(3.26+.25*y)]
    m.surface=tile.cap
    for (const y of [.28,1.83,4.26]) {
      m.beam(cream,a(y),b(y),.19)
      m.beam(y===1.83?gold:cream,b(y),c(y),.213)
    }
    for(const p of [b,c])m.beam(sea,p(.29),p(4.26),.17)
    m.beam(ink,b(.34),c(4.26),.17)
    m.quad(sea,b(.34),b(1.63),c(1.63),c(.34))
    m.surface=tile.lens
    m.beam(dir>0?'#ffb63a':'#ad3c27',c(1.89),c(3.61),.215)
    m.surface=tile.enamel
  }
  if (dir>0) tracks(m)
  else {
    for (const x of [-.44,.05,.51])
      m.tri('#8f1227',[x-.33,.057,-3],[x+.63,.057,-3],[x+.34,.057,3.1+x*3])
    m.at([.06,.03,-2.27],.23,()=>remains(m),1.13)
  }
}

export function pen(species:SpeciesId,state:PenState,work?:Job): AssetInstance {
  const set=new SetPiece(), side=penSide(species)
  const [gx,,h]=gateOf(species)
  const wire=kit('fence.wire').root as Mesh
  // Split at corners so the back wall is free at the front gate.
  for(const s of [-1,1])for(const along of [true,false]) {
    const front=s>0&&along
    const bays=new InstancedMesh(wire.geometry,wire.material,side/8-Number(front))
    let n=0
    for(let x=4-h;x<h;x+=8){
      if(front&&x===gx)continue
      bays.setMatrixAt(n++,along?new Matrix4().makeTranslation(x,0,s*h)
        :new Matrix4().makeRotationY(PI/2).setPosition(s*h,0,x))
    }
    set.root.add(bays)
  }
  const floor=exhibitPieces(species,{x:-h,z:-h,span:side},0)[0]!
  set.add(kit(floor.asset,floor.variant),[0,.01,0]).root.scale.setScalar(floor.scale)
  set.add(kit('platform.viewing'),[gx+18,0,h+5],PI)
  const gate=set.add(kit('gate.pen',penPlateVariant(species),'closed'),[gx,0,h])
  const m=cut()
  flat(m,'#a49786',0,.023,5,side,10)
  const leaves: Mesh[]=[]
  for(const doors of gate.root.children)doors.visible=false
  if(state==='held') {
    // The daytime gate's solid kick plates hid even a tall runner.
    for (const s of [-1,1]) {
      const a=cut()
      a.surface=tile.cap
      for(const y of [.25,4.46])a.box(cream,-1.32*s,y,0,2.64,.21,.25)
      for (const x of [.13,.95,1.79,2.6]) a.box(ink,-s*x,2.34,0,.088,4.31,.15)
      a.box(sea,-s*1.32,1.07,0,2.64,.33,.31)
      a.surface=tile.stop
      a.panel(paper,-s*1.32,1.08,.17,2.64,.112)
      a.surface=tile.lens
      a.box('#f6ca72',-s*2.42,1.08,.23,.41,.41,.13)
      a.panel(ink,-s*2.42,1.08,.31,.14,.22)
      const leaf=a.finish()
      leaf.position.set(gx+s*2.64,0,h)
      set.root.add(leaf)
      leaves.push(leaf)
    }
  }else{
    // Retain both portrait piers and the upper beam of the kit gate.
    twisted(m,state==='out'?1:-1)
  }
  if(state==='held')set.lights.push([gx+1,2.54,h-4,7,undefined,'sodium'])
  m.surface=tile.lens
  m.panel(paper,0,4.79,.35,4.68,.113)
  const detail=m.finish()
  detail.position.set(gx,0,h)
  set.root.add(detail)
  set.lights.push([gx,3.87,h-1.26,9],[gx-1,3.04,h+3.75,7])
  if (state==='out')set.lights.push([gx-1.22,2.46,h+8.4,4,undefined,'sodium'])
  const a=job(set,[gx-5.71,0,h+1.36],work)
  if(state!=='held')return a
  const pose=a.setPose
  return {...a,clips:[...a.clips,'in','out','closed'],clipLength:c=>a.clips.includes(c)?a.clipLength(c):1,
    setPose(c,t){
      if(c==='in'||c==='out'||c==='closed') {
        const angle=c==='closed'?0:c==='in'?-1.47:1.47
        leaves.forEach((leaf,i)=>leaf.rotation.y=i?angle:-angle)
      }else pose(c,t)
    }}
}
