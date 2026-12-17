import * as T from 'three'
import { rigidAsset } from '../kit/fx.ts'
import { clay, oval, part, rod, type Vec } from '../kit/forms.ts'

export const carcass=rigidAsset('prop.carcass',{},root=>{
  const m=clay(), hide='#725943', meat='#622b30', fascia='#b9937c', bone='#dcc6a1'
  // A butchered feed quarter on its flank. A thin rack tapers into a heavy, hide-on haunch.
  const sections=[
    [-1.48,.20,.04,.05],[-1.30,.25,.32,.18],[-.98,.37,.58,.32],[-.63,.40,.71,.38],
    [-.34,.36,.75,.33],[.08,.31,.73,.28],[.50,.25,.63,.22],[.88,.23,.48,.20],
    [1.19,.20,.28,.15],[1.43,.18,.045,.048],
  ]
  const points:number[]=[], indices:number[]=[], colors:number[]=[]
  const sides=28
  for(const [i,[z,y,w,h]] of sections.entries()) {
    for(let j=0;j<=sides;j++) {
      const a=j/sides*Math.PI*2
      const dorsal=Math.max(0,Math.sin(a))
      const open=T.MathUtils.smoothstep(z!,-.75,-.30)*(1-T.MathUtils.smoothstep(z!,.72,1.2))
      const hollow=open*dorsal**3
      points.push(-.09+.13*Math.sin(z!)+w!*Math.cos(a),y!+h!*Math.sin(a)-.39*hollow,z!)
      const pigment=new T.Color(hide).lerp(new T.Color(meat),T.MathUtils.smoothstep(hollow,.04,.42))
      colors.push(pigment.r,pigment.g,pigment.b)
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
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  root.add(new T.Mesh(skin,m))
  oval(root,m,'#83483c',[-.28,.46,-.78],[.40,.31,.50],14)
  const curve=(pts:Vec[],radius:number,color:string)=>{
    const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
    part(root,m,new T.TubeGeometry(path,12,radius,7,false),color)
  }
  for(let i=0;i<6;i++) {
    const z=-.33+i*.214, taper=1-.071*i
    const reach=.51-i*.024+.035*Math.sin(i*2)
    curve([[-.35*taper,.50-.014*i,z],[-.18*taper,.65-.015*i,z+.095],
      [.14*taper,.68-.019*i,z+.14],[reach,.52-.020*i,z+.085],
      [reach+.016,.39-.013*i,z-.022]],.037-i*.0015,bone)
  }
  curve([[-.51,.39,-1.14],[-.43,.59,-.85],[-.23,.68,-.64],[-.12,.70,-.44]],.029,fascia)
  curve([[-.38,.49,-.49],[-.36,.51,-.18],[-.31,.48,.38],[-.25,.41,.91]],.077,'#b3967a')
  // A foreshortened cut neck and the far folded hock break the oval silhouette.
  rod(root,m,hide,[-.12,.24,1.02],[-.28,.17,1.43],.27,.16,11)
  rod(root,m,meat,[-.28,.17,1.43],[-.29,.17,1.46],.151,.145,11)
  oval(root,m,bone,[-.32,.19,1.455],[.049,.043,.024],8)
  // The folded shank and opposite shoulder project beyond the rib cage on the ground.
  for(const [a,b,c] of [
    [[-.44,.32,-.78],[-1.10,.18,-.94],[-1.17,.11,-.35]],
    [[.22,.31,-.95],[.75,.21,-1.32],[.92,.10,-.91]],
    [[.34,.31,.63],[.92,.20,.83],[1.18,.103,1.35]],
  ] as [Vec,Vec,Vec][]) {
    rod(root,m,hide,a,b,.24,.132,10)
    oval(root,m,hide,b,[.159,.14,.162])
    rod(root,m,'#b89369',b,c,.119,.075,9)
    oval(root,m,bone,c,[.094,.076,.085])
  }
})
