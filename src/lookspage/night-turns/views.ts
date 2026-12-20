export const hunters = ['velociraptor', 'dilophosaurus'] as const
export const leaders = ['triceratops', 'stegosaurus', 'diplodocus', 'apex'] as const
export const gaits = ['walk', 'limp', 'run', 'limpRun'] as const
type Hunter = typeof hunters[number]
type Pair = 'standing' | 'walking' | 'running'
export type View = { d: number } & (
  | { study: 'pair'; animal: Hunter; action: Pair; left: boolean }
  | { study: 'leave'; animal: Hunter; action: 'giveUp' | 'lookBack' }
  | { study: 'turn'; animal: Hunter; action: typeof gaits[number] }
  | { study: 'leader'; animal: typeof leaders[number]; action: 'moss' | 'rust' | 'slate' }
)
export const frames = {
  giveUp: [0, 4, 8, 11, 15, 18, 21, 24],
  lookBack: [0, 3, 6, 9, 17, 21, 25, 30],
}
export const views: View[] = []
for (const animal of hunters) {
  for (const action of ['standing', 'walking', 'running'] as const)
    for (const d of [15, 20, 24, 30]) views.push({
      study: 'pair', action, animal, d, left: Math.sin(views.length * 53 + 1) < 0,
    })
  for (const action of ['giveUp', 'lookBack'] as const)
    for (const d of [8, 16]) views.push({ study: 'leave', action, animal, d })
  for (const action of gaits)
    for (const d of [3, 8, 15]) views.push({ study: 'turn', action, animal, d })
}
for (const animal of leaders) for (const action of ['moss', 'rust', 'slate'] as const) {
  if (animal !== 'triceratops' && action !== 'moss') continue
  for (const d of [20, 30, 40]) views.push({ study: 'leader', action, animal, d })
}
export const filename = (v: View) => [v.study, v.action, v.animal, v.d + 'm'].join('-') + '.png'
