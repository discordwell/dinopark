export const large = ['triceratops', 'stegosaurus', 'diplodocus', 'apex'] as const
export const pack = ['velociraptor', 'dilophosaurus'] as const
export type Beast = typeof large[number] | typeof pack[number]
export type Motion = 'flinch' | 'watch' | 'limp' | 'limpRun'
export const studies: { beast: Beast, clip: Motion, rear: boolean }[] = []
for (const beast of large) studies.push({ beast, clip: 'flinch', rear: false })
for (const beast of pack) studies.push({ beast, clip: 'watch', rear: false })
for (const rear of [false, true]) {
  for (const beast of [...pack, ...large]) studies.push({ beast, clip: 'limp', rear })
  for (const beast of pack) studies.push({ beast, clip: 'limpRun', rear })
}

export const fractions = {
  flinch: [0, .1, .2, .35, .5, .625, .75, 1],
  watch: [0, .16, .32, .46, .56, .64, .74, .85],
  limp: [0, .125, .25, .375, .5, .625, .75, .875],
  limpRun: [0, .125, .25, .375, .5, .625, .75, .875],
}
export function filename(study: typeof studies[number], distance: number) {
  return [study.beast, study.clip, study.rear ? 'rear' : 'side', distance].join('-')
}

export const models = ['velociraptor', 'triceratops', 'apex'] as const
export type Model = typeof models[number]
