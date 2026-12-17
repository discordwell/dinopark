// The viewer can freeze the same moving reflections and lamps that play during a walk.
let still: number | undefined
export function freezeGroundsTime(seconds: number | undefined) { still = seconds }
export const groundsTime = {
  get value() { return still ?? Number(document.timeline.currentTime) * .001 },
}
