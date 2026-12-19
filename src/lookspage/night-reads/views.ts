export const herd = ['stegosaurus', 'triceratops', 'gallimimus', 'diplodocus'] as const
export const pack = ['velociraptor', 'dilophosaurus'] as const
export const hunters = [...pack, 'apex'] as const
type Hunter = typeof hunters[number]
export type View = { d: number; left: boolean } & (
  | { study: 'herd'; animal: Hunter; grazer: typeof herd[number] }
  | { study: 'hit'; animal: typeof pack[number] }
)
export const views: View[] = []
const left = () => Math.sin(views.length * 257 + 3) < 0
for (const grazer of herd) for (const animal of hunters) for (const d of [15, 24, 34])
  views.push({study:'herd', grazer, animal, d, left:left()})
for (const animal of pack) for (const d of [20, 24, 30])
  views.push({study:'hit', animal, d, left:left()})
export const hitTimes = [0, .133, .267, .6, 1.04, 1.5, 2.23, 3]
export const filename = (v: View) => [v.study === 'herd' ? v.grazer : v.study, v.animal, v.d + 'm'].join('-') + '.png'
