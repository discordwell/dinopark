export type Hunter = 'velociraptor' | 'dilophosaurus'
export type Study = 'bank' | 'knockdown' | 'feint' | 'watch'
export interface View { study: Study; animal?: Hunter; d: number; unlit?: boolean }
export const views: View[] = []
for (const d of [2, 8, 20, 34]) views.push({ study: 'bank', d })
for (const study of ['knockdown', 'watch'] as const)
  for (const animal of ['velociraptor', 'dilophosaurus'] as const)
    for (const d of [15, 20, 24]) views.push({ study, animal, d })
views.push({ study: 'feint', animal: 'velociraptor', d: 2.5 })
for (const animal of ['velociraptor', 'dilophosaurus'] as const)
  views.push({ study: 'knockdown', animal, d: 20, unlit: true })
export const filename = ({ study, animal, d, unlit }: View) => [study, animal, d + 'm', unlit && 'unlit'].filter(Boolean).join('-') + '.png'

export const frames = {
  knockdown: [0, 1, 3, 5, 8, 11, 12, 14],
  feint: [0, 3, 5, 6, 8, 10, 12, 15],
  watch: [0, 2, 5, 8, 11, 16, 21, 25],
}
