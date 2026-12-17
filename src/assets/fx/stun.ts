import * as T from 'three'
import { joint, rod, oval, type Vec } from '../kit/forms.ts'
import { rigidAsset } from '../kit/fx.ts'

export const stun=rigidAsset('fx.stun',{fire:.43},root=>{
  const g=joint(root), m=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  g.name='arcs'
  // Three broken great circles: at least two arcs stay visible from any approach.
  for(let axis=0;axis<3;axis++) {
    const q=new T.Quaternion().setFromEuler(new T.Euler(axis*1.03,axis*.63,axis*.38))
    const point=(i:number):Vec=>{
      const a=i*Math.PI/10+axis*.28, r=.76+.18*Math.cos(3.37*i+axis)
      return new T.Vector3(r*Math.cos(a),r*Math.sin(a),.09*Math.cos(2.72*i)).applyQuaternion(q).toArray()
    }
    for(let i=0;i<20;i++) if((i+axis)%7!==0) {
      const a=point(i),b=point(i+1)
      rod(g,m,i%3?'#70e9dc':'#e9ffbc',a,b,.020,.012,5)
      oval(g,m,'#aafbef',a,[.022,.022,.022],6)
    }
  }
  const light=new T.PointLight('#65efd8',6,4)
  light.name='pulse'
  root.add(light)
},root=>{
  const g=root.getObjectByName('arcs')!,light=root.getObjectByName('pulse') as T.PointLight
  return (_,t)=>{
    const u=T.MathUtils.clamp(t/.43,0,1)
    g.visible=u<1
    g.scale.setScalar(.08+.92*Math.sin(Math.PI*u/2))
    g.rotation.set(.25*u,.8*u,0)
    light.intensity=6*Math.sin(Math.PI*u)
  }
})
