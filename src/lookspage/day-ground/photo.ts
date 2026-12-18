import type { BuildAct, OperationsAct } from '../../contract/game.ts'
import type { ScreenHost } from '../../game/screens.ts'
import { mountBuilder } from '../../game/builder/builderScreen.ts'
import { mountConsole } from '../../game/console/consoleScreen.ts'
import { createStage } from '../../gfx/stage.ts'
import { applyIso, isoPictureCamera } from '../../gfx/rigs/iso.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import { builderView } from '../../core/view/builderView.ts'
import { consoleView } from '../../core/view/consoleView.ts'
import { advanceOperations } from '../../core/acts/operations.ts'
import { startSeedAct } from '../../core/acts/seed.ts'
import { seedOf } from '../../core/ids.ts'
import { OrthographicCamera } from 'three'
import { pairs } from './views.ts'
import series from './s-mid-t.json?raw'
import evening from './s-day1.json?raw'

declare global {
  interface Window { islandCost: { triangles: number; calls: number; height: number } }
}

// Saved states of the round-eight builder photographs. Stop the operations
// clock at the visible progress of each print, independent of GPU speed.
function day(ticks: number) {
  let act: OperationsAct = JSON.parse(evening)
  for (let i=0; i<ticks; i++) {
    const next = advanceOperations(act, {kind:'tick',input:{command:i===0?{kind:'startDay'}:null}})
    if(!next.ok || next.state.act!=='operations') throw Error('Day ended')
    act = next.state
  }
  return consoleView(act, [])
}

const lenses: Record<string, [number,number,number]> = {
  grove:[98,239,2.35], cliff:[306,396,2.35], beach:[313,523,2.35],
  river:[517,51,2.35], together:[281,411,2.35], widest:[360,240,8], 'seed-9':[360,240,8],
}

export function expose(name:string) {
  const overlay = document.createElement('div')
  overlay.className = 'overlay'
  const stage = createStage()
  document.body.append(overlay)
  let camera = new OrthographicCamera()
  const use = stage.useCamera
  stage.useCamera = c => {
    if(c instanceof OrthographicCamera) camera=c
    use(c)
  }
  const host:ScreenHost={stage,overlay,act(){throw Error('Still')},hold(){},console(){},setUi(){}}
  const frame = Number(name)
  const draw = (() => {
    if (frame>=5 || name==='widest' || name==='island') {
      const screen=mountConsole(host)
      const view=day(frame===7 ? 300 : frame===5 ? 48 : 161)
      return (dt:number)=> screen.draw(view,dt)
    }
    const screen=mountBuilder(host)
    const state: BuildAct = JSON.parse(series)
    const view=builderView(frame>=2 && frame<=4 ? state : startSeedAct(seedOf(name.endsWith('9')?9:1)), IDLE_UI.cursor, [])
    return (dt:number)=>screen.draw(view,dt)
  })()
  draw(0)
  const by = [3,6].includes(frame) ? 2 : [4,7].includes(frame) ? -3 : 0
  if(by) stage.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{clientX:720,clientY:450,deltaY:100*by}))
  draw(1.14)
  if (!pairs.includes(name)) {
    overlay.hidden=true
    if(name.startsWith('island')) {
      camera=isoPictureCamera({min:{x:-155,z:-155},max:{x:875,z:635}},1.6)
      use(camera)
    } else {
      const [x,z,step]=lenses[name]!
      applyIso(camera,{target:{x,z},step},1.6)
    }
  }
  stage.render()
  const {triangles,calls}=stage.renderer.info.render
  window.islandCost={triangles,calls,height:camera.top}
  window.__viewerReady=true
}
