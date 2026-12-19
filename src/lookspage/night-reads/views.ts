export const herd = ['stegosaurus', 'triceratops', 'gallimimus', 'diplodocus'] as const
export const pack = ['velociraptor', 'dilophosaurus'] as const
export const hunters = [...pack, 'apex'] as const
export const gestures = ['turnCall', 'wait', 'circleCall', 'walk', 'watch', 'feint'] as const
export const turnFrames = [0, 4, 8, 11, 16, 30, 45, 60]
export const backFrames = [0, 6, 10, 16, 22, 28, 34, 40, 47, 54]
export const shotTimes = [-.5, -.2, 0, .14, .4, .53, .6, .68, .86, 1.06, 1.48, 2.25]
type Hunter = typeof hunters[number]
export type View = { d: number; left: boolean } & (
  | { study: 'herd'; animal: Hunter; grazer: typeof herd[number] }
  | { study: 'hit' | 'backAway' | 'saveSide'; animal: typeof pack[number] }
  | { study: 'gesture'; action: typeof gestures[number]; animal: Hunter }
)
export const views: View[] = []
const left = () => Math.sin(views.length * 257 + 3) < 0
for (const grazer of herd) for (const animal of hunters) for (const d of [15, 24, 34])
  views.push({study:'herd', grazer, animal, d, left:left()})
for (const animal of pack) for (const d of [20, 24, 30])
  views.push({study:'hit', animal, d, left:left()})
for (const animal of hunters) for (const d of [6, 12, 24]) for (const action of gestures) {
  if (action === 'watch' && animal === 'apex' || action === 'feint' && animal !== 'velociraptor') continue
  views.push({study:'gesture', action, animal, d, left:left()})
}
for (const animal of pack) {
  for (const d of [3, 6]) views.push({study:'backAway', animal, d, left:d === 3})
  views.push({study:'saveSide', animal, d:0, left:true})
}
export const hitTimes = [0, .133, .267, .6, 1.04, 1.5, 2.23, 3]
export const filename = (v: View) => [
  v.study === 'herd' ? v.grazer : v.study === 'gesture' ? 'gesture-' + v.action : v.study,
  v.animal, ...(v.d ? [v.d + 'm'] : []),
].join('-') + '.png'
