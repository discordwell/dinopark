import { Cut, PI, define, ease, ink, instance, paper, sides, tile } from '../kit.ts'

export default define('zone.panel',press=>{
  const m=new Cut(press)
  const black='#192c31', metal='#b7c7bc'
  m.box('#475f61',0,1.27,-.43,2.93,2.54,.54)
  m.box(black,0,.173,-.19,2.98,.346,.94)
  m.box(metal,0,1.51,-.17,2.76,2.07,.21)
  m.box(ink,0,2.52,-.284,3,.16,.79)
  m.box(black,0,1.42,-.038,.91,1.78,.12)
  m.panel('#7c9188',0,1.44,.03,.38,1.52)
  m.panel(black,0,1.44,.04,.153,1.38)
  for (const s of sides) {
    m.box(ink,.227*s,1.41,.094,.18,.39,.187)
    for (const y of [1.96,2.18]) m.box('#445452',s*.94,y,-.016,.62,.12,.12)
    // Recessed louvres and two analogue meters.
    for (let j=0;j<6;j++) m.panel('#415753',s*.93,.71+.088*j,-.052,.62,.044)
    m.at([s*.94,1.56,-.03],0,()=>{
      m.disc(ink,0,0,0,.292,.292,10)
      m.disc(paper,0,.009,0,.232,.232,10)
      m.beam(black,[0,.02,.055],[s*.098,.02,-.16],.027)
    },1,0,PI/2)
    m.box('#60726e',s*.75,3.27,-.56,.1,1.46,.1)
    m.box(metal,s*.75,3.18,-.56,.185,.16,.16)
  }
  m.box(black,0,2.74,-.2,1.12,.29,.63)
  m.box(black,0,3.42,-.2,1.04,.1,.61)
  m.box('#443931',0,3.13,-.21,.91,.49,.5)
  m.surface=tile.lit
  m.box(paper,0,2.413,-.02,1.74,.056,.13)
  const root=m.finish(false)
  const a=new Cut(press)
  a.surface=tile.stop
  a.box('#ff6924',0,3.13,-.21,.96,.51,.57)
  a.surface=tile.interlock
  a.panel('#ffd393',0,3.2,.084,.72,.089)
  const alarm=a.finish(false)
  const h=new Cut(press)
  for (const s of sides) {
    h.beam('#4a5d59',[s*.17,0,0],[s*.29,0,.72],.099)
    h.box(ink,s*.448,0,.71,.128,.23,.21)
  }
  h.surface=tile.interlock
  h.box('#ffc450',0,0,.716,.804,.174,.17)
  h.box('#fff3b2',0,.057,.806,.76,.029,.01)
  const lever=h.finish(false)
  lever.position.set(0,1.41,.095)
  root.add(alarm,lever)
  const panel=instance(root,{on:1,hold:1,dead:1},(clip,t)=>{
    const f=clip==='dead'?1:clip==='hold'?ease(t):0
    alarm.visible=f<1
    lever.rotation.x=(2*f-1)*1.08
  })
  panel.setPose('on',0)
  return panel
},(clip,t)=>clip==='dead'||(clip==='hold'&&t>=1)?[]:[[0,3.13,.32,-.82]])
