export const sites = ['front', 'back', 'yard', 'lab', 'station']
export interface Shot {
  key: string
  site: string
  d: number
  n: number
  torch?: boolean
  down?: boolean
  clip?: string
  time?: number
}
export const views: Shot[] = []
for (const site of sites)
  for (const d of [3, 10, 20])
    for (const torch of [false, true])
      for (const down of [false, true])
        for (let n = 0; n <= 4; n++) {
          const key = [site, d, torch ? 'torch' : 'dark', down ? 'down' : 'up', n].join('-')
          views.push({ site, d, torch, down, n, key })
        }
for (const d of [3, 10, 20])
  for (const n of [0, 3, 6, 8, 11, 16]) views.push({ site: 'rack', d, n, key: 'rack-' + d + '-' + n })
for (const d of [5, 20]) for (const n of [0, 2, 5]) views.push({ site: 'door', d, n, key: 'door-' + d + '-' + n })
for (const site of ['ink', 'map', 'crossed', 'marks', 'control', 'wide']) views.push({ site, d: 22, n: 2, key: site })
for (const [clip, time] of [
  ['idle', 0.55],
  ['walk', 0.25],
  ['run', 0.36],
  ['aim', 0.55],
  ['fire', 0.16],
  ['reload', 0.68],
  ['reload', 0.85],
  ['reload', 1.19],
] as const)
  views.push({ site: 'heavy', d: 8, n: 0, clip, time, key: 'heavy-' + clip + '-' + time })
for (const d of [3, 10, 20])
  for (const n of [124, 140, 148, 172]) views.push({ site: 'armoury', d, n, key: 'armoury-' + d + '-' + n })
for (const d of [1.6, 3]) for (const site of ['grip', 'keys']) views.push({ site, d, n: 2, key: site + '-' + d })
