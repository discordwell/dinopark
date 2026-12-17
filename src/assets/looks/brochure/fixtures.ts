import { NIGHT_LIGHTS, NIGHT_PRINT } from '../../../core/data/look.ts'
export { relayLens } from '../../../core/data/look.ts'

// Use the same emitters that the game schedules for its far points and brief lights.
export const walkLamp = [0, NIGHT_PRINT.lampHeight, 0, NIGHT_PRINT.power.walkLamp] as const
export const eventPower = {
  relay: NIGHT_LIGHTS.relayLantern.power,
  flare: NIGHT_LIGHTS.flare.power,
  muzzle: NIGHT_LIGHTS.muzzle.power,
  alarm: NIGHT_LIGHTS.alarm.power,
  reset: NIGHT_LIGHTS.relayOn.power,
}
export const resetSeconds = NIGHT_LIGHTS.relayOn.seconds
export function muzzleLight(t: number): [number, number, number, number][] {
  const { seconds, power } = NIGHT_LIGHTS.muzzle
  return t < seconds ? [[0, 0, 0, power * (1 - t / seconds)]] : []
}
