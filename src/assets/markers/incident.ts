import { ExtrudeGeometry, Shape } from 'three'
import { cream, iron, ochre, structure } from '../kit/buildings.ts'
import { part } from '../kit/forms.ts'
import { mapPlate } from '../kit/props.ts'

// Clipped tips keep a fine keyline around the alarm triangle, even at map scale.
const warning = [[-.14,-2.55],[.14,-2.55],[2.48,1.56],[2.40,1.73],[-2.40,1.73],[-2.48,1.56]] as const
export const incident = structure('marker.incident', b => {
  b.bar(iron,[0,0,0],[0,.21,0],2.33,2.56,32)
  b.bar('#843e42',[0,.21,0],[0,.34,0],2.56,2.63,32)
  // Three thick interrupted locator arcs stand proud of the alarm housing.
  for (let i=0;i<3;i++) {
    const start=i*Math.PI*2/3+.13, end=start+Math.PI*2/3-.26
    const rim=new Shape()
    rim.absarc(0,0,3,start,end,false)
    rim.absarc(0,0,2.57,end,start,true)
    rim.closePath()
    const arc=new ExtrudeGeometry(rim,{depth:.12,curveSegments:10,bevelEnabled:false}).rotateX(-Math.PI/2)
    part(b.g,b.m,arc,ochre,[0,.242,0])
  }
  mapPlate(b,warning,.33,.17,1,cream)
  mapPlate(b,warning,.50,.19,.89,'#e54a40')
  mapPlate(b,[[-.18,.26],[.18,.26],[.28,-1.20],[-.28,-1.20]],.69,.11,1,'#fff0ca')
  b.bar('#fff0ca',[0,.69,.82],[0,.80,.82],.28,.28,12)
})
