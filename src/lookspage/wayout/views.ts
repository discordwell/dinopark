export const views: Record<string, number[]> = {}
for (const range of ['start', '40', '10']) for (const n of [0,2,4]) views[`board-${range}-${n}`] = [0]
views.map = [0]
for (const range of [30,8]) for (const n of [0,1]) views[`job-${range}-${n}`] = [0]
views.heliFar = [0,.65,1.29,1.86,3,3.73]
views.heliNear = [0,.56,1.17,2.04,2.79,3.76]
views.heliWait = [0,.42,1.18,2.05,2.67,3.47]
views.armAtDoor = [0,.21,.41,.56,.73,.91,1.19,1.5]
views.parks = [0,1,2,3,4,5]
views.stunFall = [-.5,0,.48,.8,1.08,1.36,1.82,2.65]
views.stunRise = [2.65,3.75,22.65,23.34,23.98,24.68,25.49,26.45]
views.mirror = [.8,1.36,1.7,2.07,2.38,2.65]
export function columns(view: string) {
  return view === 'parks' ? 2 : views[view]!.length
}
