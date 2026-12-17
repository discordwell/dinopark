import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'
import { getAsset } from '../../assets/registry.ts'
import { batchCopies, lookStock, shadowPass, type Light } from '../../assets/looks/brochure/index.ts'
import { flock } from '../../assets/looks/brochure/herd-stock.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { TOP_DOWN } from '../../core/data/look.ts'
import { createIsoCamera, applyIso } from '../../gfx/rigs/iso.ts'

const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'set-builder'
const pair = view==='set-pair', feed=view==='diplodocus-feeding', charge=view==='triceratops-charge'
const far = view==='herd-far' || view==='set-overview'
const live = far || (view.startsWith('animal.') && view.endsWith('-builder'))
const group = far || view==='set-builder'
const animals = ['stegosaurus','triceratops','gallimimus','diplodocus'] as const
type Species = typeof animals[number]
const species = animals.find(s=>view.includes(s)) ?? 'triceratops'
const PI = Math.PI
const time = Number(params.get('t') ?? (feed ? 2.6 : species==='stegosaurus' && view.endsWith('breach') ? 0.275 : 1.14))
if (!Number.isFinite(time) || time<0) throw Error('Expected a nonnegative time')
type Point = [number,number]
type Subject = {asset:AssetInstance;clip:string;offset:number}

function cameraFor(night:boolean,aspect:number) {
  if(night){
    const camera=new T.PerspectiveCamera(pair?68:52,aspect,0.09,34)
    const distance = charge ? 10 : pair ? 6.3 : species==='diplodocus' ? 6.5 : species==='gallimimus' ? 7 : 7.4
    camera.position.set(12,1.64,12+distance)
    camera.lookAt(12,species==='diplodocus'?2.75:species==='gallimimus'?1.21:1.68,12)
    return camera
  }
  const camera=createIsoCamera()
  if(live){
    applyIso(camera,{target:{x:far?12:0,z:far?12:0},step:far?PLAN_LOOK.zoomSteps.length-1:PLAN_LOOK.zoomStart},aspect)
    return camera
  }
  const w=(pair?38:feed?32:group?184:103)/2
  const target = new T.Vector3(...(pair?[0,3.2,0]:feed?[-21,4.1,0]:group?[1,0,9]:[1,0,3]) as [number,number,number])
  Object.assign(camera,{left:-w,right:w,top:w/aspect,bottom:-w/aspect,near:1,far:720})
  camera.position.copy(target).add(new T.Vector3(220,Math.sqrt(2/3)*220,220))
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  return camera
}

function picture(look:Look){
  const night=look==='breach'
  const renderer=new T.WebGLRenderer({ antialias:!night, stencil:!night, preserveDrawingBuffer:true })
  if(night) renderer.domElement.className='night'
  document.body.append(renderer.domElement)
  const scene=new T.Scene()
  const shop=lookStock(look)
  if(night)scene.add(shop.atmosphere())
  const lamps:Light[]=[]
  const still:{key:string;asset:AssetInstance}[]=[]
  const cast:Subject[]=[], guests:Subject[]=[], runners:Subject[]=[]
  const make=(name:AssetName,variant=0)=>getAsset(name,assetSpec(name).size,variant,look)
  function place(name:AssetName,x:number,z:number,variant=0,yaw=0,k=1,clip=''){
    const asset=make(name,variant)
    asset.root.position.set(x,0,z)
    asset.root.rotation.y=yaw
    asset.root.scale.setScalar(k)
    if(clip)asset.setPose(clip,0)
    still.push({key:name+'#'+variant+clip,asset})
    return asset.root
  }
  function animal(s:Species,x:number,z:number,yaw:number,k:number,clip:string,offset=0){
    const asset=make(`animal.${s}`)
    asset.root.position.set(x,0.025,z)
    asset.root.scale.setScalar(k)
    asset.root.rotation.y=yaw
    const subject={asset,clip:params.get('clip')??clip,offset}
    if(s==='gallimimus') runners.push(subject)
    else {cast.push(subject);scene.add(asset.root)}
  }
  function person(x:number,z:number,yaw:number,k:number,y=0.028,clip='walk'){
    const id=guests.length
    const asset=make('person.guest',id)
    asset.root.position.set(x,y,z)
    asset.root.rotation.y=yaw
    asset.root.scale.setScalar(k)
    guests.push({asset,clip,offset:id*0.147})
  }
  function lamp(x:number,z:number,lit=true){
    place('prop.lamp',x,z,0,PI/4,1,lit?'on':'dead')
    if(lit)lamps.push([x,6.07,z,11])
  }
  function tree(x:number,z:number,i:number,k=1){
    place(i%3?'plant.sea-almond':'plant.areca',x,z,i%4,i*2.37,k)
    place(i%2?'plant.rosette':'plant.heliconia',x+0.95,z+0.8,i%4,i*1.81,k)
  }
  const path=new Set<string>()
  function road(x:number,z:number){path.add(x+','+z)}
  function avenue(x:number,z:number,n:number,vertical=false){
    for(let i=0;i<n;i++)road(x+(vertical?0:24*i),z+(vertical?24*i:0))
  }
  function loop(start:number,end:number){
    for(const edge of [start,end]){
      avenue(start,edge,(end-start)/24+1)
      avenue(edge,start,(end-start)/24+1,true)
    }
  }
  function streets(){
    for(const key of path){
      const [x,z]=key.split(',').map(Number) as Point
      const side=(a:number,b:number)=>path.has((x+a)+','+(z+b))
      const mask=+side(0,-24)+2*Number(side(24,0))+4*Number(side(0,24))+8*Number(side(-24,0))
      place('ground.path',x,z,mask+(night?16:0)).position.y=0.021
      if(night)continue
      const east=side(24,0)
      const k=live?PLAN_LOOK.guestScale:feed?1:group?1.9:1.43
      for(let i=0;i<(live?3:6);i++) {
        const along=(i-1.3)*(live?6.6:3.8)+Math.sin(x+z+i)*1.14
        const lane=(i%2?1:-1)*(0.76+Math.sin(i+z)**2*1.45)
        person(x+(east?along:lane),z+(east?lane:along),(east?PI/2:0)+(i%2?PI:0),k)
      }
      if(!feed || x!==-36)lamp(x+5.55,z+5.55)
      if(!live){
        for(let i=0;i<7;i++) {
          const along=-11+i*2.31
          if(east && !side(0,-24))place('plant.rosette',x+along,z-5.34,i%3,i,1.12)
          if(!east && !side(-24,0))place('plant.rosette',x-5.34,z+along,i%4,i,1.12)
        }
      }
    }
  }
  function pen(x:number,z:number,cells:number,id:number){
    const r=12*cells
    const ground=place('ground.pen',x,z,id)
    ground.position.y=0.017
    ground.scale.set(r/20,1,r/16)
    for(let side=0;side<4;side++){
      const angle=side*PI/2
      for(let i=0;i<cells*3;i++){
        const along=i*8-r+4, gate=side===0 && i===1
        const X=x+Math.cos(angle)*along+Math.sin(angle)*r, Z=z+Math.cos(angle)*r-Math.sin(angle)*along
        if(night && !gate && side===0 && i===2) continue
        place(gate?'gate.pen':'fence.electric',X,Z,gate?id:0,angle,1,gate?(night?'open':'closed'):night?'dead':'on')
        if(gate && night)for(const s of [-1,1])lamps.push([X+3.36*s,5.78,Z+0.87,-6])
      }
    }
  }
  function paddock(s:Species,x:number,z:number,cells:number,id:number){
    pen(x,z,cells,id)
    const r=12*cells
    for(let i=0;i<7;i++) tree(x-r*0.77+i*r*0.228,z-r*(0.76+0.102*Math.cos(i*2)),i+id,(live?1.55:0.9)+i%3*0.11)
    if(s==='gallimimus'){
      const spots:Point[]=[[-0.51,0.21],[-0.21,0.16],[0.09,0.215],[0.43,0.21],[0.59,-0.086],[0.17,-0.081],[-0.15,-0.147],[-0.42,-0.19]]
      spots.forEach(([u,v],i)=>animal(s,x+(u+v)*r,z+(v-u)*r,i>3?-0.8:2.31+0.2*Math.cos(i),live?3.4:1.74,'walk',0.173*i))
    }else{
      const scale=s==='diplodocus'?(live?1:1.49):live?TOP_DOWN.animalScale:pair?3.4:2.74
      animal(s,x,z,s==='triceratops'?1.93:s==='stegosaurus'?-0.73:2.22,scale,'walk')
    }
  }
  place('ground.park',0,0,0,0,live?2.6:1)
  if(night){
    pen(24,-24,2,7)
    avenue(-36,12,5)
    avenue(12,36,2,true)
    lamp(7.16,16.68)
    lamp(25,6.62)
    lamp(-1,6.62,false)
    for(const [x,z] of [[-1,4],[2,2],[21,4],[30,6],[1,19],[27,21],[18,22]] as const)tree(x,z,x)
    if(species==='gallimimus'){
      const spots:Point[]=[[10.9,13.8],[15.3,11.9],[7.9,11.1],[12.4,9.28],[17.2,8.25],[6.6,8.24],[13.2,5.13],[10,3.1]]
      spots.forEach(([x,z],i)=>animal(species,x,z,i%3===1?-1.15:1.63-0.1*i,1,'run',i*0.136))
    }else if(species==='stegosaurus') animal(species,12,12,0.65,1,'attack')
    else if(species==='diplodocus')animal(species,12,12,-1.36,1,'walk')
    else animal(species,12,12,charge?0:pair?0.27:-0.84,1,charge||pair?'charge':'roar')
  }else if(feed){
    pen(0,0,2,7)
    avenue(-36,-36,4,true)
    const light=PLAN_LOOK.light
    const sun=new T.DirectionalLight(light.sun,light.sunIntensity)
    sun.position.set(...light.sunFrom)
    scene.add(sun,new T.HemisphereLight(light.sky,light.ground,light.skyIntensity))
    place('platform.viewing',-27.12,0,0,-PI/2)
    for(const z of [0,-1.18,-2.31,1.08,2.35])person(-25.33,z,PI/2,1,4.77,z===0?'wave':'idle')
    animal(species,-12.92,0,-PI/2,1,'eat')
    for(let i=0;i<6;i++)tree(-19+i*1.86,-9-2*Math.cos(i),i)
  }else if(group){
    const side=live?4:2
    const p=12*(side+1)
    paddock('stegosaurus',12-p,12-p,side,5)
    paddock('triceratops',12+p,12-p,side,8)
    paddock('gallimimus',12-p,12+p,live?3:2,3)
    paddock('diplodocus',live?48:12+p,live?48:12+p,2,7)
    loop(12-p*2,12+p*2)
    avenue(12-p*2,12,side*2+3)
    avenue(12,12-p*2,side*2+3,true)
    if(view!=='herd-far')place('building.visitor-center',live?-96:-72,live?96:24,0,PI/4,live?2:1.23)
  }else{
    const n=live?(species==='diplodocus'?2:species==='gallimimus'?3:4):2
    const c=n%2?12:0
    paddock(species,c,c,n,7)
    loop(c-n*12-12,c+n*12+12)
    const axis=c-n*12-12
    place('building.visitor-center',axis-36,0,0,PI/4,live?1.72:1.12)
    for(const [x,z] of [[-30,-24],[-33,-13],[29,15],[30,-6],[38,-22],[42,9],[-22,29],[13,-30],[-12,-28],[3,29],[26,-32]] as const)
      tree(c+x*n/2,c+z*n/2,Math.abs(z),live?1.65:1.09)
  }
  if(live){
    for(let i=0;i<63;i++){
      const x=Math.cos(i*2.4)*(144+i%4*47),z=Math.sin(i*2.4)*(144+i%5*33)
      for(let j=0;j<4;j++)tree(x+12*Math.cos(j*3.56),z+10*Math.sin(j*3.56),i+j,1.8+0.74*Math.sin(i+j))
    }
  }
  streets()
  const camera=cameraFor(night,16/9)
  const distance=([x,y,z]:Light)=>camera.position.distanceToSquared(new T.Vector3(x,y,z))
  lamps.sort((a,b)=>distance(a)-distance(b))
  const bounds=new T.Box3()
  const scenery=batchCopies(still.filter(({asset})=>!night || bounds.setFromObject(asset.root).distanceToPoint(camera.position)<34))
  const crowd=batchCopies(guests.map(({asset})=>({key:'person.guest',asset})))
  const birds=flock(runners.map(s=>s.asset))
  scene.add(scenery.root,crowd.root,birds.root)
  const fixed=night?undefined:shadowPass([scenery.root])
  const moving=night?undefined:shadowPass([crowd.root,birds.root,...cast.map(s=>s.asset.root)])
  if(fixed && moving)scene.add(fixed.mesh,moving.mesh)
  return (t:number)=>{
    for(const s of [...cast,...guests,...runners])s.asset.setPose(s.clip,t+s.offset)
    birds.update()
    crowd.update()
    moving?.update()
    const w=innerWidth/(pair?2:1),h=innerHeight,aspect=w/h
    renderer.setPixelRatio(night?1:Math.min(devicePixelRatio,1.5))
    renderer.setSize(night?Math.round(180*aspect):w,night?180:h,false)
    const size=renderer.getDrawingBufferSize(new T.Vector2())
    shop.setLights({sun:[-0.49,0.55,0.71],time:t,viewport:[size.x,size.y],eye:0.72,lamps,fog:[10,34]})
    renderer.render(scene,cameraFor(night,aspect))
    const {triangles,calls}=renderer.info.render
    return {triangles,calls,textureBytes:shop.bytes}
  }
}
const scenes=pair?[picture('builder'),picture('breach')]:[picture(view.endsWith('breach')||charge?'breach':'builder')]
let seconds=time
function frame(){
  const scene={triangles:0,calls:0,textureBytes:0}
  for (const draw of scenes) {
    const stats=draw(seconds)
    scene.triangles+=stats.triangles
    scene.calls+=stats.calls
    scene.textureBytes+=stats.textureBytes
  }
  Object.assign(window,{__stats:{...scene,scene}})
}
frame()
window.__viewerReady=true
addEventListener('resize',frame)
addEventListener('keydown',({key})=>{
  if(key==='ArrowRight'||key==='ArrowLeft'){
    seconds=Math.max(0,seconds+(key==='ArrowRight'?0.1:-0.1))
    frame()
  }
})
