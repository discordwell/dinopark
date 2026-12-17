import * as T from 'three'
import { joint, rod } from '../kit/forms.ts'
import { rigidAsset } from '../kit/fx.ts'

export const tracer=rigidAsset('fx.tracer',{fire:.19},root=>{
  const g=joint(root), m=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  g.name='streak'
  rod(g,m,'#f39045',[0,0,-3],[0,0,.8],.003,.020,7)
  rod(g,m,'#ffe191',[0,0,.8],[0,0,2.73],.020,.025,7)
  rod(g,m,'#fffde1',[0,0,2.73],[0,0,3],.025,.009,7)
},root=>{
  const g=root.getObjectByName('streak')!
  return (_,t)=>{
    const u=T.MathUtils.clamp(t/.19,0,1)
    g.scale.z=.01+.99*Math.sin(Math.PI*u)
    g.position.z=(2*u-1)*3*(1-g.scale.z)
    g.visible=u<1
  }
})
