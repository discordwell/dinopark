import { iron, steel, structure } from '../kit/buildings.ts'
import { mapPlate } from '../kit/props.ts'

const shield = [[0,1.5],[1.5,.51],[1.5,-.99],[1.12,-1.5],[0,-1.22],
  [-1.12,-1.5],[-1.5,-.99],[-1.5,.51]] as const

export const team = structure('marker.team', b => {
  const ivory = '#fff0cd'
  mapPlate(b,shield,0,.18,.89,iron)
  mapPlate(b,shield,.18,.22,1,steel)
  mapPlate(b,shield,.40,.12,1,ivory)
  mapPlate(b,shield,.52,.075,.82,'#305978')
  // The crew uses a single heading over a round pip, picked out in uniform ivory.
  mapPlate(b,[[0,1.00],[.88,.35],[.88,-.18],[0,.42],[-.88,-.18],[-.88,.35]],
    .595,.105,1,ivory)
  b.bar(ivory,[0,.595,-.54],[0,.70,-.54],.25,.25,16)
})
