import { define } from '../definition.ts'
import { Cut, gold, ink, instance, paper, PI, red, tile } from '../ink.ts'

export default define('prop.flare',press=>{
  const m=new Cut(press)
  m.at([0,.025,0],0,()=>{
    m.post(red,0,-.031,0,.019,.202)
    m.post(ink,0,-.134,0,.025,.032)
    m.post(paper,0,-.049,0,.02,.074)
    m.post(gold,0,.061,0,.022,.031)
    m.surface=tile.stop
    m.post(red,0,.092,0,.024,.034,.021)
  },1,0,PI/2)
  const body=m.finish(false)
  // Only the core gutters. The game's flare light and glow own the plume.
  const tip=new Cut(press)
  tip.surface=tile.stop
  tip.lathe(red,[[-.021,.014,.012],[.012,.021,.019],[.023,.006,.005,.007,.016]],6)
  tip.surface=tile.pin
  tip.post(paper,0,.009,.014,.009,.029,.004,6)
  const ember=tip.finish(false)
  ember.position.set(0,.025,.115)
  body.add(ember)
  return instance(body,{burn:1},(_,t)=>{
    ember.scale.set(.86+.14*Math.cos(t*14*PI),.82+.18*Math.sin(t*18*PI),.8+.2*Math.sin(t*8*PI))
  })
})
