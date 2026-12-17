import * as T from 'three'
import { rigidAsset } from '../kit/fx.ts'
import { clay, oval, part, rod, type Vec } from '../kit/forms.ts'

export const carcass=rigidAsset('prop.carcass',{},root=>{
  const m=clay(), hide='#977654', meat='#9e5555', fascia='#d6aaa0', bone='#e6d4aa'
  // A butchered feed quarter on its flank. A thin rack tapers into a heavy, hide-on haunch.
  const sections=[
    [-1.48,.20,.04,.05],[-1.30,.25,.32,.18],[-.98,.37,.58,.32],[-.63,.40,.71,.38],
    [-.34,.36,.75,.33],[.08,.31,.73,.28],[.50,.25,.63,.22],[.88,.23,.48,.20],
    [1.19,.20,.28,.15],[1.43,.18,.045,.048],
  ]
  const points:number[]=[], indices:number[]=[]
  const sides=14
  for(const [i,[z,y,w,h]] of sections.entries()) {
    for(let j=0;j<=sides;j++) {
      const a=j/sides*Math.PI*2
      points.push((-.09+.13*Math.sin(z!))+w!*Math.cos(a),y!+h!*Math.sin(a),z!)
      if(i && j) {
        const k=i*(sides+1)+j
        indices.push(k-sides-2,k-sides-1,k-1,k-sides-1,k,k-1)
      }
    }
  }
  const skin=new T.BufferGeometry()
  skin.setAttribute('position',new T.Float32BufferAttribute(points,3))
  skin.setIndex(indices)
  skin.computeVertexNormals()
  part(root,m,skin,hide)
  oval(root,m,meat,[.10,.39,.15],[.57,.31,.93],18).rotation.z=-.21
  oval(root,m,'#b87265',[-.28,.46,-.78],[.40,.31,.50],14)
  const curve=(pts:Vec[],radius:number,color:string)=>{
    const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
    part(root,m,new T.TubeGeometry(path,12,radius,7,false),color)
  }
  for(let i=0;i<6;i++) {
    const z=-.33+i*.214, taper=1-.071*i
    curve([[.70*taper,.26,z],[.66*taper,.49,z-.045],[.42*taper,.656-.009*i,z-.089],
      [.11,.728-.007*i,z-.135]],.041-i*.001,bone)
  }
  curve([[-.51,.39,-1.14],[-.43,.59,-.85],[-.23,.68,-.64],[-.12,.70,-.44]],.029,fascia)
  // The folded shank and opposite shoulder project beyond the rib cage on the ground.
  for(const [a,b,c] of [
    [[-.44,.32,-.78],[-1.10,.18,-.94],[-1.17,.11,-.35]],
    [[.34,.31,.63],[.92,.20,.83],[1.18,.103,1.35]],
  ] as [Vec,Vec,Vec][]) {
    rod(root,m,hide,a,b,.24,.132,10)
    oval(root,m,hide,b,[.159,.14,.162])
    rod(root,m,'#b89369',b,c,.119,.075,9)
    oval(root,m,bone,c,[.094,.076,.085])
  }
})
