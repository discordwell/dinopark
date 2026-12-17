import { Box3, Group, Object3D, Vector3 } from 'three'
import { Cut, type V, instance, tile, arc, gold, paper, ink, red, PI } from './ink.ts'

// A cross section along Z, listed from the far end towards the viewer. The
// centre can wander in both axes, e.g. from the radius to the metacarpals.
export type Section = [z: number, y: number, w: number, h: number, x?: number]
export function loft(m: Cut, sections: Section[], color: string | ((row: number, sector: number)=>string), count = 8) {
  const rings = sections.map(([z,y,w,h,x=0])=>Array.from({length:count}, (_,i):V=>{
    const [s,c]=arc(i,count)
    return [x+w*s,y+h*c,z]
  }))
  const paint=(row:number,i:number)=>typeof color === 'string'?color:color(row,i)
  for(let j=1;j<rings.length;j++) {
    const a=rings[j-1]!, b=rings[j]!
    for(let i=0;i<count;i++){
      const next=(i+1)%count
      m.quad(paint(j-1,i),a[i]!,b[i]!,b[next]!,a[next]!)
    }
  }
  for(const j of [0,rings.length-1]) {
    const r=rings[j]!
    for(let i=1;i<count-1;i++)m.tri(paint(j?j-1:0,i),r[0]!,r[j?i+1:i]!,r[j?i:i+1]!)
  }
}

// A four-point compass on any +Z surface, from the roof down to a brass stud.
export function rose(m:Cut, center:V, radius:number) {
  m.at(center,0,()=>{
    for(let i=0;i<4;i++)m.at([0,0,0],0,()=>{
      m.tri(i?paper:gold,[-.23,.23,0],[0,1,0],[0,0,.04])
      m.tri(i?gold:red,[0,0,.04],[0,1,0],[.23,.23,0])
    },1,i*PI/2)
  },radius)
}

export function rim(m: Cut, radius:number, width:number, depth:number, color:string, n=16) {
  for(let i=0;i<n;i++){
    const p=(k:number,r:number,z:number):V=>{
      const [s,c]=arc(k,n)
      return [s*r,c*r,z]
    }
    const a=radius-width
    m.quad(color,p(i,a,depth),p(i,radius,depth),p(i+1,radius,depth),p(i+1,a,depth))
    m.quad(ink,p(i,a,depth),p(i+1,a,depth),p(i+1,a,0),p(i,a,0))
    m.quad(color,p(i,radius,0),p(i+1,radius,0),p(i+1,radius,depth),p(i,radius,depth))
  }
}

// The catalogue displays loose equipment on the floor. Installing it on the
// camera resets only the root transform. All poses below the root are always
// in eye space, including while the renderer detaches and reuses an item.
export function equipment(part:Object3D, lengths:Record<string,number>, pose:(clip:string,t:number)=>void) {
  const root=new Group()
  root.add(part)
  const model=instance(root,lengths,pose)
  pose('idle',0)
  root.quaternion.copy(part.quaternion).invert()
  const box=new Box3().setFromObject(root,true)
  const center=box.getCenter(new Vector3())
  root.position.set(-center.x,-box.min.y,-center.z)
  root.addEventListener('added',()=>{
    root.position.set(0,0,0)
    root.quaternion.identity()
  })
  return model
}

export const flesh='#eba679', skinLight='#ffd1a0', joint='#b56b51', nail='#ffdfbd'

// Short, broad thumbnail and the translucent crescent at its root.
export function thumb(m:Cut, side:number) {
  m.surface=tile.leaflet
  m.lathe((i,j)=>i===3||i===4?joint:j===2?skinLight:flesh,[
    [-.046,.025,.021],[-.012,.022,.019,.006*side],[.012,.017,.016,.003*side],[.035,.015,.013,-.004*side],[.041,.01,.009,-.005*side]
  ],8)
  m.at([-.002*side,.025,.014],0,()=>{
    m.panel(nail,0,0,0,.019,.019)
    m.panel(skinLight,0,-.009,.0005,.014,.004)
  },1,.24*side,-.12)
  m.panel(joint,.004*side,.006,.017,.018,.002)
}
