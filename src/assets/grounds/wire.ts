import { structure, steel, foot, mint } from '../kit/buildings.ts'

export const wire = structure('fence.wire', b => {
  const low=.16, high=2.79
  for(const x of [-3.90,0,3.90]){
    b.box(foot,[x,.11,0],[.20,.22,.30])
    b.bar(steel,[x,.20,0],[x,2.94,0],.078,.062,8)
    b.bar(mint,[x,2.90,0],[x,3,0],.091,.058,8)
    for(const y of [.23,1.43,2.77]) b.box('#9ba99b',[x,y,.02],[.16,.062,.17])
  }
  // Clip each strand to the selvedge. The two diagonals pass on opposite sides of a crossing.
  for(const direction of [-1,1]){
    for(let base=-7; base<=4; base+=.42){
      const start=Math.max(-3.91,base), end=Math.min(3.91,base+(high-low)*.82)
      if(end<=start) continue
      const z=direction*.020
      b.bar('#9aa99b',[direction*start,low+(start-base)/.82,z],
        [direction*end,low+(end-base)/.82,z],.014,.014,4)
    }
  }
  b.bar('#83988b',[-4,low,0],[4,low,0],.026,.026,6)
  b.bar('#b0bba9',[-4,high,0],[4,high,0],.043,.043,8)
})
