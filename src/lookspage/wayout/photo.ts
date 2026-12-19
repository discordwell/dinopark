import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { lookStock, socketVariant, worldLights, wayOutPicture, relayInk, wayOutInk,
  rifleRound, parkBanners, stageStun, saveFlash, type Light } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P, MAP_FACE } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createHeldOverWorld } from '../../game/fp/held.ts'
import { paperHeading, youArrow } from '../../game/fp/mapFace.ts'
import { parkPicture } from '../../game/builder/parkPicture.ts'
import { layout, site } from '../back/layout.ts'
import { views, columns } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
renderer.info.autoReset = false
const print = createNightPrint(renderer)
const held = createHeldOverWorld()
const stock = lookStock('breach')
const w = 1280, h = 800
print.fit(w, h)
const scale = h / P.rows
function page(width = w, height = h) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  return ctx
}
const frame = page()
export const canvas = frame.canvas
const brass = page(84,17)
brass.fillStyle = '#091217db'
brass.fillRect(0,0,84,17)
for(let i=0;i<12;i++) rifleRound(brass,2+i*6+Math.floor(i/4)*4,2,i<6)
const corners = new Map<string, HTMLImageElement>()
export async function prepare() {
  for (const [k,n] of [[4,0],[4,1],[4,2],[4,4],[3,1],[5,0]] as const) {
    const {svg,width,height} = wayOutPicture(k,n)
    const image = new Image()
    image.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ', `<svg width="${Math.round(width*scale)}" height="${Math.round(height*scale)}" `))
    await image.decode()
    corners.set(k+'-'+n,image)
  }
}

function makeMap() {
  const { entities, meadow } = layout('park')
  entities.push({ ...entities[0]!, asset: 'building.strongpoint', key:'shelter',
    at:{x:540,y:0,z:300}, length:null, clip:'closed', scale:1 })
  const plan = parkPicture(renderer,{site,entities,meadow},{width:976,height:602})
  const ctx = page(...MAP_FACE.sheet)
  ctx.fillStyle = MAP_FACE.paper
  ctx.fillRect(0,0,192,122)
  ctx.drawImage(plan.canvas,24,72,820,505,3,3,186,116)
  function project(x:number,z:number): [number,number] {
    const {u,v}=plan.toPicture(x,z)
    return [3+(u*976-24)*186/820,3+(v*602-72)*116/505]
  }
  function at(x:number,z:number): [number,number] {
    const [u,v] = project(x,z)
    return [Math.round(u),Math.round(v)]
  }
  wayOutInk(ctx,...at(540,300))
  relayInk(ctx,...at(204,372),15)
  relayInk(ctx,...at(516,108),15)
  const gate = entities.find(e => e.asset === 'gate.pen' && e.at.x > 288 && e.at.z < 230)!
  relayInk(ctx,...at(gate.at.x,gate.at.z),15,true)
  const me = { x:132, y:228 }
  ctx.beginPath()
  for (const [x,y] of youArrow(...at(me.x,me.y), paperHeading(project,me,-Math.PI/2), 10)) ctx.lineTo(x,y)
  ctx.closePath()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#fff5d5'
  ctx.stroke()
  ctx.fillStyle = MAP_FACE.red
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = MAP_FACE.line
  ctx.stroke()
  plan.texture.dispose()
  const map = new T.CanvasTexture(ctx.canvas)
  map.minFilter = map.magFilter = T.NearestFilter
  map.generateMipmaps = false
  return new T.MeshBasicMaterial({map,toneMapped:false})
}
let map: T.Material | undefined
const deals = [
  parkBanners(41,['stegosaurus','gallimimus','triceratops']),
  parkBanners(76,['diplodocus','velociraptor','dilophosaurus']),
]

export function photograph(view: string, t: number) {
  const [what,range,amount] = view.split('-')
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(P.fovDegrees,1.6,P.near,P.far)
  const hand = new T.Group()
  const air = stock.atmosphere()
  scene.add(camera,air)
  camera.add(hand)
  camera.position.y = 1.65
  const lamps: Light[] = []
  const owned: {dispose():void}[] = []
  function put(name:AssetName,x=0,d=0,clip='',variant=0,yaw=0,y=0,seconds=t) {
    const a = getAsset(name,assetSpec(name).size,variant,'breach')
    a.root.position.set(x,y,-d)
    a.root.rotation.y = yaw
    if(clip) a.setPose(clip,seconds)
    if(name.startsWith('fp.')) hand.add(a.root)
    else scene.add(a.root)
    lamps.push(...worldLights(a.root))
    owned.push(a)
    return a
  }
  let done = Number(amount ?? 0)
  const waiting = view === 'heliWait'
  const door = range === 'start' || view === 'armAtDoor' || view === 'map' || view === 'parks'
  if (!waiting) {
    put('ground.park',0,0,'',0,0,-.025)
    for(const d of [0,24]) put('ground.path',0,d,'',5)
    for(const s of [-1,1]) {
      if (view !== 'parks') put('prop.lamp',s*6.05,7.9,'on',deals[0]![s+1])
      put('plant.areca',s*9.8,13,'',3,s*2)
      put('plant.heliconia',s*6.8,9,'',1)
      put('plant.rosette',s*6.3,6,'',4)
      put('fence.electric',s*18,19,'dead',0,1.57)
    }
  }
  if (door && view !== 'parks') {
    put('person.detail',-.91,5.8,'death',15,-.24,0,2)
    put('prop.fall',-.91,5.8,'',0,0,.018)
    put('prop.crate',3,6,'',0,.26)
    lamps.push([-1.1,2.9,-5.6,4])
    camera.rotation.x = -.095
  }
  if (view === 'map') {
    const model = put('fp.map',0,0,'idle',0,0,.1,.5)
    const face = model.root.getObjectByName('face') as T.Mesh
    map ??= makeMap()
    face.material = map
    done = 1
  } else {
    const clip = view === 'armAtDoor' ? view : 'idle'
    for (const name of ['fp.hands','fp.rifle'] as const) put(name,0,0,clip,0,0,0,clip === 'idle' ? 0 : t)
  }
  held.over(hand)
  if (view.startsWith('heli')) done=4
  if (what === 'board' || waiting || view === 'armAtDoor') {
    // Compact's starting eye is (194,108) looking east. Rotate the
    // whole survey into camera space. Keep a clear view across the park.
    const variant = socketVariant(Array.from({length:4},(_,i)=>i<done?'lever':null))
    const d = door ? 202 : waiting ? 8.65 : Number(range)+10
    put('building.strongpoint',door ? -72 : 0,d,done===4?'open':'closed',variant)
    if (!door && !waiting) camera.lookAt(d === 20 ? .87 : 0,4,10-d)
  }
  if (what === 'job') {
    const d = Number(range), clip = done ? 'on' : 'dead'
    put('relay.box',0,d,clip,12)
    put('marker.relay',0,d,clip)
    put('gate.pen',13,d+11,'open',202)
    camera.lookAt(.102*d,3.2,-d)
  }
  if (view === 'heliFar') {
    put('vehicle.helicopter',-91+t*40,405-t*27,view,0,.42,62-5*t)
    camera.rotation.x = .06
  }
  if (view === 'heliNear') {
    put('vehicle.helicopter',-10+2.58*t,49-8.52*t,view,0,.65+.21*t,17-2.72*t)
    camera.rotation.x = .285
  }
  if (waiting) {
    const stride = Math.min(t/3.47,1)
    camera.position.set(4.6-2.47*stride,1.65+8.01,.3-5.93*stride)
    put('vehicle.helicopter',1.55,9.85,view,0,Math.PI/2,8.01)
    camera.lookAt(2.74-.38*stride,10.065-.25*stride,-9.85)
  }
  if (view === 'parks') {
    const row = Math.floor(t/2), faces = deals[t%2]!
    const variant = faces[row]!
    // Preserve the foreground scale. Each gate sees the next banner in its own park.
    put('prop.lamp', t%2 ? -.4 : -2.6, 16,'on',faces[(row+1)%faces.length])
    if (t%2) put('plant.areca',-3.13,11,'',1,1.3)
    else put('prop.bench',-3.22,9,'',faces[row],1.57)
    put('prop.lamp',-2.31,6.1,'on',variant)
    put('gate.pen',4.58,7.2,'open',variant)
    camera.rotation.x = .14
  }
  if (view.startsWith('stun') || view === 'mirror') {
    camera.rotation.x = -.155
    const mirror = view === 'mirror'
    const name = mirror ? 'animal.triceratops' : 'animal.velociraptor'
    const man = put('person.detail',0,0,'',12)
    const animal = put(name)
    stageStun(man,animal,name,new T.Vector3(),0,t,mirror,put('prop.fall'))
    if (t===0 || t===.8) lamps.push(...saveFlash(man,put('fx.muzzle'),true))
  }
  const dist = ([x,y,z]:Light) => x*x+z*z+(camera.position.y-y)**2
  lamps.sort((a,b)=>dist(a)-dist(b))
  stock.setLights({...P.lighting,lamps:lamps.slice(0,16),time:8+t,viewport:[print.viewport.x,print.viewport.y]})
  renderer.info.reset()
  print.render(scene,camera)
  const {triangles,calls} = renderer.info.render
  frame.drawImage(renderer.domElement,0,0,w,h)
  const k = view==='map' ? 3 : view==='parks' && t%2 ? 5 : 4
  const hud = corners.get(k+'-'+done)!
  frame.drawImage(hud,w-16-hud.width,16)
  frame.drawImage(brass.canvas,12,h-97,Math.round(84*scale),Math.round(17*scale))
  for(const a of owned) a.dispose()
  return {triangles,calls}
}

export function sheet(view:string) {
  const times = views[view]!, cols = columns(view)
  const ctx = page(cols*w,times.length/cols*h)
  const costs = times.map((t,i) => {
    const cost = photograph(view,t)
    ctx.drawImage(canvas,i%cols*w,Math.floor(i/cols)*h)
    return {t,...cost}
  })
  return {data:ctx.canvas.toDataURL(),costs}
}
declare global {
  interface Window { wayout: typeof sheet }
}
