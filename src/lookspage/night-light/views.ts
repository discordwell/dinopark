export const views = {
  outside: '04  /  The first step outside',
  ices: '06  /  Ice cream on the walk',
  fence: '07  /  The flare at the wire',
  empty: '09  /  Between pools',
  gate: '10  /  The way out of the pen',
  plate: '11  /  Against the Security wall',
  number: '03  /  The broken latch',
  dome: 'Command from the walk',
  grille: '08  /  Behind the grille',
  counter: 'Security with the power back',
  pond: 'The floodplain',
  hall: 'The ticket windows',
  pad: 'The landing pad',
  river: 'The river at the turn',
  switch: 'At the relay',
}
export type View = keyof typeof views
export const names = Object.keys(views) as View[]
