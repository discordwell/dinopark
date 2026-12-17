import { ExtrudeGeometry, Mesh, Shape, Vector3, type Camera } from 'three'
import { cream, iron, structure } from '../kit/buildings.ts'
import { part } from '../kit/forms.ts'
import { mapPlate } from '../kit/props.ts'

// The clipped corners and both enamel layers share the triangle's incenter.
const warning = [[-.14,-2.78],[.14,-2.78],[2.48,1.42],[2.40,1.59],[-2.40,1.59],[-2.48,1.42]] as const
export const incident = structure('marker.incident', b => {
  b.bar(iron,[0,0,0],[0,.21,0],2.33,2.56,32)
  b.bar('#78303b',[0,.21,0],[0,.34,0],2.56,2.63,32)
  for (let i=0;i<3;i++) {
    const start=i*Math.PI*2/3+.13, end=start+Math.PI*2/3-.26
    const rim=new Shape()
    rim.absarc(0,0,3,start,end,false)
    rim.absarc(0,0,2.62,end,start,true)
    rim.closePath()
    const arc=new ExtrudeGeometry(rim,{depth:.12,curveSegments:10,bevelEnabled:false}).rotateX(-Math.PI/2)
    part(b.g,b.m,arc,'#ff7052',[0,.242,0])
  }
  const rim = new Shape()
  warning.forEach(([x,z], i) => i ? rim.lineTo(x,-z) : rim.moveTo(x,-z))
  const casting = new ExtrudeGeometry(rim,{depth:.15,bevelThickness:.07,bevelSize:.07,bevelSegments:1})
  part(b.g,b.m,casting.rotateX(-Math.PI/2),cream,[0,.41,0])
  mapPlate(b,warning,.617,.043,.925,'#e44135')
  mapPlate(b,[[-.21,.27],[.21,.27],[.31,-1.45],[-.31,-1.45]],.66,.14,1,'#fff5df')
  b.bar('#fff5df',[0,.66,.91],[0,.80,.91],.31,.31,16)
}, root => {
  // The console starts facing -Z and turns by quarters. Lettering on a map symbol
  // follows screen up in plan, but stays on the horizontal casting at eye level.
  const badge = root.children[0] as Mesh
  const forward = new Vector3()
  function orient(camera: Camera) {
    camera.getWorldDirection(forward)
    badge.rotation.y = forward.y < -.7 ? Math.atan2(-forward.x, -forward.z) : 0
    badge.updateMatrixWorld()
  }
  badge.onBeforeRender = (_renderer, _scene, camera) => orient(camera)
  badge.onBeforeShadow = (_renderer, _scene, camera, shadowCamera) => {
    orient(camera)
    // The shadow pass computes its model-view matrix before invoking this hook.
    badge.modelViewMatrix.multiplyMatrices(shadowCamera.matrixWorldInverse, badge.matrixWorld)
  }
  return () => {}
})
