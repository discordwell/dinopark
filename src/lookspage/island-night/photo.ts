import * as T from 'three'
import type { AssetInstance } from '../../contract/assets.ts'
import { lookStock, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { kit } from '../../assets/looks/brochure/island-night/stock.ts'
import { gateOf,pen,type PenState } from '../../assets/looks/brochure/island-night/pen.ts'
import { plane, strip, type PlaneState } from '../../assets/looks/brochure/island-night/plane.ts'

const renderer = new T.WebGLRenderer({preserveDrawingBuffer:true})
renderer.info.autoReset=false
const print=createNightPrint(renderer), stock=lookStock('breach')
const frame=document.createElement('canvas').getContext('2d')!
export const canvas=frame.canvas
canvas.width=1280
canvas.height=800
frame.imageSmoothingEnabled=false
print.fit(1280,800)

export function photograph(view:string) {
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(P.fovDegrees,1.6,P.near,P.far)
  scene.add(camera, stock.atmosphere())
  const fixtures:Light[]=[], assets:AssetInstance[]=[]
  function put(a:AssetInstance,x=0,z=0,yaw=0,y=0){
    a.root.position.set(x,y,z)
    a.root.rotation.y=yaw
    scene.add(a.root)
    fixtures.push(...worldLights(a.root))
    assets.push(a)
    return a
  }
  function eye(x:number,z:number,u:number,v:number,h=1.65,grade=0) {
    camera.position.set(x,grade+1.65,z)
    camera.lookAt(u,h+grade,v)
  }
  const [name,range]=view.split('-') as [string,string]
  put(kit('ground.park'),0,0,0,-.026)
  if(['whole','wrecked','overrun'].includes(name)) {
    const whole=name==='whole'
    put(strip(false),0,50,-Math.PI/2)
    put(plane(name as PlaneState,4,2,false),0,0,0,.12)
    if(range==='150')eye(0,150,0,0,5,.12)
    if(range==='40')eye(-16,Math.sqrt(1344),0,0,4.2,.12)
    if(range==='socket')eye(-3.79,14.47,-2.61,12.54,1.22,.12)
    if(range==='door')eye(-10.2,6.1,-2.67,5.41,whole?2.27:1.9,.12)
  }
  if(name==='air'){
    put(strip(false),0,50,-Math.PI/2)
    put(plane('overrun',4,range==='ready'?4:2,false),0,0,0,.12)
    if(range==='nest')eye(-12.48,18,-8,11,1.18,.12)
    if(range==='cargo')eye(-12.75,-6,-2.7,-2.3,3.6,.12)
    if(range==='ready')eye(-7.42,5.4,-2.58,5.4,2.7,.12)
  }
  if(['held','out','den','gate'].includes(name)) {
    const [x,,z]=gateOf('gallimimus')
    const gate=put(pen('gallimimus',name==='gate'?'held':name as PenState),-x,-z)
    if(name==='held')put(kit('animal.gallimimus',0,'walk'),-.32,-1.68,1.53).setPose('walk',.51)
    if(name==='den'){
      put(kit('animal.velociraptor',0,'eat'),-1.41,-1.23,2.37).setPose('eat',1.81)
      put(kit('animal.velociraptor',0,'idle'),1.27,-1.24,-.61).setPose('idle',.33)
    }
    if(name==='gate'){
      gate.setPose(range,0)
      put(kit('animal.gallimimus',0,'walk'),0,range==='in'?-.25:.27,range==='in'?Math.PI:0).setPose('walk',.44)
      eye(1.97,7,0,0,1.87)
    } else if(range==='20') eye(-4,Math.sqrt(384),0,0,1.75)
    else eye(-.64,4.96,0,0,name==='held'?2.05:name==='out'?.45:1.31)
  }
  const d=([x,,z]:Light)=>Math.hypot(camera.position.x-x,camera.position.z-z)
  const lamps=fixtures.filter(l=>d(l)<34).sort((a,b)=>d(a)-d(b)).slice(0,16)
  stock.setLights({...P.lighting,lamps,time:8,viewport:[print.viewport.x,print.viewport.y]})
  renderer.info.reset()
  print.render(scene,camera)
  const {triangles,calls}=renderer.info.render
  frame.drawImage(renderer.domElement,0,0,1280,800)
  for(const a of assets)a.dispose()
  return {triangles,calls,lamps:lamps.length}
}
