import { structure } from '../kit/buildings.ts'
import { consoleDesk } from './desk.ts'

export const commandConsole = structure('bunker.console', consoleDesk, (root) => {
  const displays = root.getObjectByName('displays')!
  return (clip) => {
    displays.visible = clip !== 'dead'
  }
}, { idle: 3, dead: 1 })
