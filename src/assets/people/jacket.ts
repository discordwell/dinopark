import * as T from 'three'
import type { AnimalRig, Ring, Weight } from '../kit/animal.ts'

/** Pattern cut around the back, ending at two separate front edges below the belt. */
export function dinnerJacket(rig:AnimalRig, cloth:string, binding:Weight) {
  const rows: Ring[]=[[1.496,.083,.095,.12],[1.458,.193,.144,.58],[1.403,.219,.158,.53],
    [1.31,.217,.164,.35],[1.18,.191,.148,.22],[1.044,.218,.165,.20],[.907,.242,.182,.28],
    [.882,.245,.184,.31],[.879,.239,.179,.31]]
  const vertices:number[]=[], indices:number[]=[]
  const segments=22
  for(const [y,rx,rz,gap] of rows) {
    for(let j=0;j<=segments;j++) {
      const a=gap+(Math.PI*2-2*gap)*j/segments
      const lateral=Math.sin(a), depth=Math.cos(a)
      // Slightly squared skirts clear the seat and both moving thigh seams.
      const power=y<1.18?.74:1
      vertices.push(rx*Math.sign(lateral)*Math.abs(lateral)**power,y,rz*Math.sign(depth)*Math.abs(depth)**power)
    }
  }
  for(let row=0;row<rows.length-1;row++) for(let j=0;j<segments;j++) {
    const i=row*(segments+1)+j
    indices.push(i,i+segments+1,i+1,i+1,i+segments+1,i+segments+2)
  }
  const shell=new T.BufferGeometry()
  shell.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  shell.setIndex(indices)
  rig.add(shell,cloth,binding)
  for(const side of [-1,1]) {
    const lapel=new T.BufferGeometry()
    lapel.setAttribute('position',new T.Float32BufferAttribute([
      side*.068,1.494,.064, side*.146,1.455,.114, side*.119,1.428,.133,
      side*.144,1.406,.131, side*.047,1.257,.164, side*.084,1.421,.154],3))
    const faces=[0,1,5,1,2,5,2,3,4,2,4,5]
    lapel.setIndex(side>0?faces.reverse():faces)
    rig.add(lapel,'#f0dcb5',binding)
  }
}

export const founderCloth='#dfcba4', founderSkin='#ab765a', founderCoral='#dc6856'
