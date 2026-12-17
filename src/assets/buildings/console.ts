import { withLights } from '../looks/brochure/lights.ts'
import { structure } from '../kit/buildings.ts'
import { consoleDesk } from './desk.ts'

const desk = structure('bunker.console', consoleDesk, (root) => {
  const displays = root.getObjectByName('displays')!
  return (clip) => {
    displays.visible = clip !== 'dead'
  }
}, { idle: 3, dead: 1 })

export const commandConsole = withLights(desk, clip => clip === 'dead' ? [] : [[0, 1.3, 0.5, 2]])
