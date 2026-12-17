import { define } from '../definition.ts'
import { Cut, gold, instance, paper, PI, random } from '../ink.ts'
import { numberPlate } from '../number.ts'

export default define('ground.pen', (press, variant) => {
  const m = new Cut(press)
  const r = random(27)
  // Low relief separations, from the grass at -.009 up to the white digits at zero.
  m.at([0,-.009,0],0, () => {
    m.quad('#a0d051', [-20,0,16], [20,0,16], [20,0,-16], [-20,0,-16])
    for (let i=0;i<15;i++) {
      m.disc(i%2 ? '#aada55' : '#8ac644', r()*32-16, .004+i*.0005, r()*24-12, 2+r()*1.5, 1+r()*2, 11,.21)
    }
    for (const [x,z,a,b] of [[0,4,12,6], [-6,9,7,4], [-10,13,4.6,2.6]] as const) {
      m.disc('#cddd73',x,.015+z*.0003,z,a*1.08,b*1.08,22,.12)
      m.disc('#eedd89',x,.022+z*.0003,z,a,b,22,.12)
    }
    for (const [x,z,a,b] of [[6,-7,8,4.9], [-7,-7,5,3], [-1,-6,6.5,3.5]] as const) {
      for (const [i,col] of ['#8ac64b','#fff3ba','#52dcd4','#10adc0'].entries())
        m.disc(col,x,.032+i*.009+x*.0003,z,a*(1.21-i*.09),b*(1.21-i*.1),24,.18)
      for (let i=0;i<11;i++) {
        const u=x+(r()-.5)*a, v=z+(r()-.5)*b
        m.quad(i%2 ? '#a2f4dd' : '#67dcd6',[u,.066,v],[u+r()*1.6,.066,v],[u+1,.066,v+.1],[u,.066,v+.1])
      }
    }
    m.at([10,.07,9], PI/4, () => {
      m.disc('#5b9f3b',0,0,0,4.23,5,28)
      m.disc(gold,0,.006,0,4.09,4.84,28)
      m.disc(paper,0,.012,0,3.7,4.37,28)
      m.at([0,.02,0],0,()=>numberPlate(m,variant,5.36,5.72),1,0,-PI/2)
    })
  },[1,.1,1])
  return instance(m.finish(false))
})
