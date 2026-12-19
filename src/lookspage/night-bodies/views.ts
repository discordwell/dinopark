export type Hunter = 'velociraptor' | 'dilophosaurus'
export type Study = 'bank' | 'knockdown' | 'feint' | 'watch'
export interface View { study: Study; animal?: Hunter; d: number }
export const views: View[] = []
for (const d of [2, 8, 20, 34]) views.push({ study: 'bank', d })
for (const study of ['knockdown', 'watch'] as const)
  for (const animal of ['velociraptor', 'dilophosaurus'] as const)
    for (const d of [15, 20, 24]) views.push({ study, animal, d })
views.push({ study: 'feint', animal: 'velociraptor', d: 2.5 })
export const filename = ({ study, animal, d }: View) => [study, animal, d + 'm'].filter(Boolean).join('-') + '.png'
