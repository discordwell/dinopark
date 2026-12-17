import * as T from 'three'
import { groundSpill, halo, incandescent, rigidAsset } from '../kit/fx.ts'
import { joint, oval, rod, type Vec } from '../kit/forms.ts'

export const muzzle = rigidAsset('fx.muzzle', { fire: .115 }, root => {
  const flash = joint(root), hot = incandescent(7)
  flash.name = 'flash'
  // +Z is the barrel axis (the first-person socket supplies its own yaw).
  // Keep all four vents in one transverse plane just ahead of the crown.
  oval(flash,hot,'#fff7c3',[0,0,.057],[.082,.082,.083],10)
  for (let i=0; i<4; i++) {
    const a = i*Math.PI/2+.19, x = Math.cos(a), y = Math.sin(a)
    const elbow: Vec = [.095*x,.095*y,.064]
    rod(flash,hot,'#ffce62',[.038*x,.038*y,.064],elbow,.050,.033,6)
    rod(flash,hot,'#f36614',elbow,[.205*x,.205*y,.064],.034,.002,5)
  }
  rod(flash,hot,'#ffcf66',[0,0,.075],[0,0,.237],.070,.041,8)
  rod(flash,hot,'#ff8c24',[0,0,.237],[0,0,.54],.041,.001,8)
  halo(flash,'#ff761a',.58,[0,0,.110],[.36,.36,.44])
  groundSpill(flash,'#ff932d',1.45,1.80)
}, root => {
  const flash = root.getObjectByName('flash')!
  return (_,t) => {
    const u = T.MathUtils.clamp(t/.115,0,1)
    flash.visible = u<1
    flash.scale.setScalar(.04+.96*Math.sin(Math.PI*(.20+.80*u))**.65)
  }
})
