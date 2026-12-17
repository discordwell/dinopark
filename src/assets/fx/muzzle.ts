import * as T from 'three'
import { groundSpill, halo, incandescent, rigidAsset } from '../kit/fx.ts'
import { joint, oval, rod, type Vec } from '../kit/forms.ts'

export const muzzle = rigidAsset('fx.muzzle', { fire: .115 }, root => {
  const flash = joint(root), hot = incandescent(7)
  flash.name = 'flash'
  oval(flash,hot,'#fff7c3',[0,0,0],[.093,.092,.106],10)
  for (let i=0; i<4; i++) {
    const a = i*Math.PI/2+.19, x = Math.cos(a), y = Math.sin(a)
    const elbow: Vec = [.095*x,.095*y,.018]
    rod(flash,hot,'#ffce62',[.038*x,.038*y,-.035],elbow,.050,.033,6)
    rod(flash,hot,'#f36614',elbow,[.218*x,.218*y,.095+.036*(i%2)],.034,.002,5)
  }
  rod(flash,hot,'#ff9c38',[0,0,.045],[0,0,.32],.067,.002,7)
  halo(flash,'#ff761a',.58,[0,0,.018],[.43,.43,.44])
  groundSpill(flash,'#ff932d',1.45,1.80)
}, root => {
  const flash = root.getObjectByName('flash')!
  return (_,t) => {
    const u = T.MathUtils.clamp(t/.115,0,1)
    flash.visible = u<1
    flash.scale.setScalar(.04+.96*Math.sin(Math.PI*(.20+.80*u))**.65)
  }
})
