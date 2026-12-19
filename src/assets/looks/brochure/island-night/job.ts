import { cream,gold,ink,sea,tile,type V } from '../ink.ts'
import { kit,cut,bolt,SetPiece } from './stock.ts'
import { part } from './wreck.ts'

export type Job = 'ready'|'taken'

// Units have the same sockets and carrying handle at both ends of
// the route. The key belongs on the moving crossbar, not the mast.
export function job(set:SetPiece, at:V, state?:Job) {
  if(!state)return set.finish()
  const on=state==='taken'
  const mast=set.add(kit('marker.relay',0,on?'on':'dead'),at)
  const m=cut()
  m.box(ink,0,1.25,0,1.16,.76,.54)
  for(const s of [-1,1]){
    m.box(sea,s*.506,1.39,0,.17,.91,.58)
    m.box(cream,s*.51,1.45,.3,.046,.69,.04)
    m.box(gold,s*.501,1.82,0,.19,.067,.59)
  }
  if(!on)m.at([0,1.34,.13],0,()=>part(m))
  for(const s of [-1,1]) {
    m.at([0,1.43,s*.422],s<0?Math.PI:0,()=>bolt(m,on,[0,0,0],.47))
  }
  const mount=m.finish()
  mount.position.set(...at)
  const bar=cut()
  bar.surface=tile.lens
  bar.box(on?'#394743':'#ffbc45',0,0,.45,1.33,.19,.13)
  for(const s of [-1,1])bar.panel(ink,.48*s,0,.519,.083,.19)
  const handle=bar.finish()
  mount.add(handle)
  handle.position.y=on?.82:1.82
  set.root.add(mount)
  set.lights.push([at[0],at[1]+2.35,at[2]+1.24,4.5])
  return set.finish({dead:1,hold:1,on:1},(clip,t)=>{
    if(on)return
    const share=clip==='hold'?Math.min(1,Math.max(0,t)):0
    handle.position.y=1.82-share
    mast.setPose(share?'hold':'dead',share)
  })
}
