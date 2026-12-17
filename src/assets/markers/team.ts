import { cream, iron, mint, sea, steel, structure } from '../kit/buildings.ts'
import { mapPlate } from '../kit/props.ts'

const shield = [[0,1.5],[1.5,.51],[1.5,-.99],[1.12,-1.5],[0,-1.22],
  [-1.12,-1.5],[-1.5,-.99],[-1.5,.51]] as const

export const team = structure('marker.team', b => {
  mapPlate(b,shield,0,.18,.89,iron)
  mapPlate(b,shield,.18,.25,1,steel)
  mapPlate(b,shield,.43,.09,.99,mint)
  mapPlate(b,shield,.52,.075,.90,sea)
  // Paired rank chevrons share the reserve's directional marking on the response bonnet.
  for (const [z,color] of [[-.63,'#baf1d3'],[.20,cream]] as const) {
    mapPlate(b,[[0,z+.72],[1.02,z+.05],[1.02,z-.44],[0,z+.18],[-1.02,z-.44],[-1.02,z+.05]],
      .595,.105,1,color)
  }
})
