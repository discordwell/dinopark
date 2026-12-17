import * as T from 'three'
import { rigidAsset } from '../kit/fx.ts'
import { joint, oval, rod, type Vec } from '../kit/forms.ts'

export const muzzle=rigidAsset('fx.muzzle',{fire:.115},root=>{
  const g=joint(root), hot=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  g.name='flash'
  oval(g,hot,'#fff4c1',[0,0,-.10],[.080,.082,.153])
  for(let i=0;i<7;i++) {
    const a=i*2.39996, x=Math.cos(a), y=Math.sin(a), r=.155+.036*Math.cos(i*1.7)
    const knee:Vec=[x*r*.47,y*r*.47,-.057],end:Vec=[x*r,y*r,.115+.082*Math.sin(i*1.23)]
    rod(g,hot,'#ffac45',[0,0,-.22],knee,.047,.049,7)
    rod(g,hot,'#ffad48',knee,end,.049,.002,7)
    rod(g,hot,'#fff2ad',[x*.026,y*.026,-.14],[x*r*.75,y*r*.75,.074],.03,.002,6)
  }
  rod(g,hot,'#fff8cd',[0,0,-.08],[0,0,.31],.064,.002,9)
  const light=new T.PointLight('#ffc173',12,7)
  light.name='flash light'
  root.add(light)
},root=>{
  const g=root.getObjectByName('flash')!,light=root.getObjectByName('flash light') as T.PointLight
  return (_,t)=>{
    const u=T.MathUtils.clamp(t/.115,0,1), intensity=Math.sin(Math.PI*u)**.55
    g.visible=u<1
    g.scale.setScalar(.01+.99*intensity)
    g.rotation.z=.74*u
    light.intensity=17*intensity
  }
})
