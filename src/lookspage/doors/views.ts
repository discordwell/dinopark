// Each row runs from a whole approach to a single detail within reach.
export const rows = {
  gate: ['open', 'closed', 'overlap', 'post'],
  vault: ['dead', 'partial', 'clear', 'bar'],
  count: ['one', 'two', 'three', 'four', 'five', 'six'],
  station: ['empty', 'unpowered', 'later', 'staffed'],
  circuit: ['inlet', 'dead', 'on'],
  dome: ['closed', 'open', 'breached'],
  rail: ['whole', 'scarf', 'broken'],
  flowers: ['west', 'north', 'east'],
}
export const distances = [10, 4, .8]
export const views = Object.entries(rows).flatMap(([group, states]) =>
  states.flatMap((state, row) => distances.map((d, col) =>
    ({ group, state, row, col, d, name: [group, state, d].join('-') }))))
