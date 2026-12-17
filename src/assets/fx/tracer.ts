import * as T from 'three'
import { groundSpill, halo, incandescent, rigidAsset } from '../kit/fx.ts'
import { joint, rod } from '../kit/forms.ts'

export const tracer = rigidAsset('fx.tracer',{fire:.19},root=>{
  const g=joint(root), hot=incandescent(6)
  g.name='streak'
  rod(g,hot,'#ec6517',[0,0,-3],[0,0,.8],.005,.023,7)
  rod(g,hot,'#ffc469',[0,0,.8],[0,0,2.73],.023,.025,7)
  rod(g,hot,'#ffffcf',[0,0,2.73],[0,0,3],.025,.013,7)
  halo(g,'#ff9b35',.86,[0,0,.02],[.115,.115,3.10])
  halo(g,'#fff0a1',.95,[0,0,2.77],[.17,.17,.33])
  groundSpill(g,'#ffad47',.56,3.1)
},root=>{
  const g=root.getObjectByName('streak')!
  return (_,t)=>{
    const u=T.MathUtils.clamp(t/.19,0,1)
    g.scale.z=.015+.985*Math.sin(Math.PI*u)
    g.position.z=(2*u-1)*3*(1-g.scale.z)
    g.visible=u<1
  }
})
