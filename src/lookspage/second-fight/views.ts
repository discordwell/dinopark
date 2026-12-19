export const animals = ['velociraptor', 'dilophosaurus'] as const
export type Animal = typeof animals[number]
export const views = ['mourn', 'struck-left', 'struck-right', 'rise-rail', 'rise-sign', 'pace', 'eyes-sign', 'eyes-job'] as const
export type View = typeof views[number]

export function frames(view: View, animal: Animal) {
  switch (view) {
    case 'mourn': return [0, 9, 13, 18, 25, 46, 57, 64]
    case 'struck-left': case 'struck-right': return [0, 2, 4, 6, 8, 10, 12, 14]
    case 'rise-rail': case 'rise-sign': return [0, 3, 6, 9, 13, 16, 20, 24]
    case 'pace': return Array.from({length: 8}, (_, i) => Math.round(i * (animal === 'velociraptor' ? 4.5 : 6)))
    case 'eyes-sign': case 'eyes-job': return [0, 12, 24, 36, 48, 60, 72, 84]
  }
}
export const distances = (view: View) => view.startsWith('eyes') ? [0] : [7, 15, 24]
export const filename = (animal: Animal, view: View, d: number) => animal + '-' + view + (d ? '-' + d : '') + '.png'
