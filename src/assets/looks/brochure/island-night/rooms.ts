import { Cut,blue,cream,glass,gold,ink,paper,PI,red,sea,tile } from '../ink.ts'
import { control,resort } from '../island/arrival.ts'
import { shelter,restaurant,lodge } from '../island/facilities.ts'
import { flat } from '../terrain.ts'
import { cut,kit,landmark,SetPiece } from './stock.ts'
import { job,type Job } from './job.ts'
import { workPoints } from './workshops.ts'

function lounger(m:Cut) {
  for(const s of [-1,1]){
    m.box(cream,.36*s,.4,.34,.064,.08,1.37)
    m.beam(cream,[s*.36,.42,-.32],[s*.36,1.03,-.83],.063)
    for(const z of [-.21,.77])m.box(ink,.36*s,.21,z,.062,.45,.062)
  }
  for(let i=-2;i<=2;i++) {
    const c=i%2?paper:blue
    m.box(c,i*.138,.41,.34,.139,.043,1.32)
    m.beam(c,[i*.138,.42,-.32],[i*.138,1.03,-.83],.14,.051)
  }
}

export function hotel(full:boolean,work?:Job) {
  const set=new SetPiece(),wall=cut(),m=cut()
  wall.at([0,.01,0],0,()=>resort(wall,full,true),.48)
  wall.surface=tile.lens
  for(const s of [-1,1]) {
    for(let i=0;i<3;i++)for(let j=0;j<5;j++) {
      const x=s*(5.68+2.09*j)
      wall.panel((i*3+j+s)%4===0?'#16484a':(i+j)%3?'#e59546':'#ffe8a4',x,1.97+i*2.688,-.97,1.84,1.19)
    }
    for(let i=0;i<4;i++)wall.panel('#a3e7de',s*1.37,4.8+i*2.64,.89,2.25,.87)
    wall.panel('#ffc968',s*.94,1.25,1.34,1.68,2.25)
    set.lights.push([s*6,3.1,1.3,5,undefined,'sodium'],[s*7,.92,9,5])
  }
  m.surface=tile.water
  m.disc(blue,0,.092,7.2,9.25,4.51,24)
  m.surface=tile.enamel
  for(const [x,z,r] of [[-8.9,11.23,.15],[5.2,12,.48],[9.41,10,-.69],[-11.71,6.1,1.68]] as const)
    m.at([x,.46,z],r,()=>lounger(m),1,PI/2)
  const at=workPoints.resort
  m.at(at,0,()=>{
    m.box(sea,0,1.16,-.19,1.76,2.3,.26)
    for(const s of [-1,1]) {
      m.beam(ink,[s*.67,.32,0],[s*1.38,.32,-1.63],.119)
      m.box(cream,s*1.38,1,-1.88,.13,1.46,.52)
    }
  })
  set.add(kit('prop.left',5),[3.61,.08,12.71],1)
  set.lights.push([0,1.43,12.18,6])
  set.root.add(landmark(wall),m.finish())
  return job(set,at,work)
}

export function refuge(armoury:boolean, rounds:number, shelf:'gun'|'shell'|'empty') {
  if(!Number.isInteger(rounds)||rounds<0||rounds>16)throw RangeError('Expected 0–16 rounds')
  const offset=armoury?{gun:124,shell:148,empty:172}[shelf]:100
  const a=kit('station.security',offset+rounds,'staffed')
  if(armoury) {
    const m=cut()
    m.surface=tile.lens
    m.panel(ink,0,4.6,2.63,2.59,1.75)
    for(const x of [-.59,0,.59]){
      m.panel(gold,x,4.42,2.66,.38,.67)
      m.panel(cream,x,4.02,2.66,.44,.085)
      m.tri('#ee8c49',[x-.19,4.74,2.67],[x+.19,4.74,2.67],[x,5.25,2.67])
    }
    const sign=landmark(m)
    a.root.add(sign)
    return {...a,dispose(){sign.geometry.dispose();a.dispose()}}
  }
  return a
}

export function guests() {
  const set=new SetPiece(),wall=cut(),m=cut()
  wall.at([0,0,0],0,()=>shelter(wall),.36)
  wall.surface=tile.lens
  for(const s of [-1,1]) {
    // A second, lower set of windows in front of the dome. The visitors
    // are silhouettes caught against interior light, never live actors.
    wall.at([s*3.65,1.69,5.99],s*.52,()=>{
      wall.box(ink,0,0,0,3.68,1.58,.8)
      wall.panel('#ffce75',0,0,.404,3.38,1.36)
      for(let i=-1;i<=1;i++){
        const x=i*1.04,y=.18-.12*Math.sin(i*3+s)
        wall.at([x,y,.43],0,()=>{
          wall.box('#402335',0,-.58,0,.74,.48,.05)
          wall.box('#522a24',0,-.34,.01,.21,.41,.06)
          wall.box('#422030',0,0,.02,.47,.61,.064)
          wall.panel(i===s?'#865139':'#c07a41',0,-.071,.061,.36,.41)
          for (const t of [-1,1])wall.panel(ink,t*.091,.026,.069,.073,.056)
          wall.panel('#391421',.016,-.16,.069,.071,.083)
          if(i===s)for(let t=0;t<4;t++)wall.panel(ink,-.41+t*.046,.11,.064,.034,.29-.028*t)
        })
      }
      for (const x of [-.51,.51])wall.box(sea,x,0,.52,.076,1.41,.08)
    })
    m.box(sea,.69*s,1.39,7.3,1.32,2.7,.24)
    m.box(ink,.69*s,1.52,7.45,1.32,.57,.16)
    m.box(gold,.69*s,1.51,7.55,1.32,.14,.06)
    set.lights.push([s*3.4,2.1,7.24,4,undefined,'sodium'])
  }
  m.surface=tile.lens
  m.box('#cf4424',0,1.52,7.62,.48,.34,.079)
  wall.box('#c8ffff',0,3.39,7.94,4.51,.143,.17)
  set.lights.push([0,3.27,8.31,5])
  set.root.add(landmark(wall),m.finish())
  return set.finish()
}

export function stand(boat:boolean) {
  const set=new SetPiece(),m=cut()
  // The striped day canopy without the vessel or car.
  flat(m,boat?'#b18363':'#888283',0,.05,0,10.12,13.57)
  for(let j=-3;j<=3;j++){
    m.box(j%2?blue:paper,j*1.38,3.45,-2.53,1.38,.46,6.67)
    if(boat)flat(m,ink,0,.057,j*1.72,10,.061)
  }
  for(const s of [-1,1]){
    for(const z of [-3,.92])m.box(cream,s*4.37,1.61,z,.69,3.22,.69)
    if(boat){
      m.box(ink,s*2.76,.34,5.14,.46,.68,.46)
      m.box(cream,s*2.76,.68,5.14,.83,.15,.33)
      m.beam(ink,[0,.16,2.72],[s*1.56,1.18,2.72],.17)
      m.beam(ink,[0,.16,4.77],[s*1.56,1.18,4.77],.17)
    }else{
      flat(m,cream,s*1.84,.061,3,.18,6.61)
      for(const j of [-1,1])flat(m,ink,s*.96+j*.112,.066,3.45,.15,6.33)
      m.box(gold,s*.97,.16,.61,.95,.27,.46)
    }
  }
  if(boat) {
    m.surface=tile.water
    flat(m,glass,0,.028,15.1,24,16.58)
  }
  m.surface=tile.lens
  m.box('#96cbb9',0,3.22,.81,4.76,.17,.18)
  set.lights.push([0,3,1.31,8])
  set.root.add(m.finish())
  return set.finish()
}

export function other(name:'control'|'restaurant'|'lodge') {
  const set=new SetPiece(),m=cut()
  m.at([0,0,0],0,()=>({control,restaurant,lodge})[name](m),.37)
  if(name==='control'){
    m.box(sea,0,1.53,4.23,3.6,3.06,.52)
    m.surface=tile.lens
    m.panel('#071923',0,1.36,4.52,2.4,2.72)
    m.box('#e6f8db',0,2.88,4.56,3.05,.27,.17)
    m.box('#852e29',0,1.32,4.54,2.22,2.51,.06)
    m.panel(ink,0,1.98,4.6,1.52,.62)
    m.box(cream,0,1,4.63,1.98,.15,.13)
    set.lights.push([0,2.8,5.6,7])
  }
  set.root.add(landmark(m))
  return set.finish()
}
