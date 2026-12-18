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
  seal: 'Security after the relay, from behind',
  woken: 'The rack inside the staffed station',
  feed: 'Electric fence under load',
  pond: 'The floodplain',
  hall: 'The ticket windows',
  arch: 'The entrance from the park',
  pad: 'The landing pad',
  river: 'The river at the turn',
  silhouette: 'Across a dark walk',
  switch: 'At the relay',
}
export type View = keyof typeof views
export const names = Object.keys(views) as View[]
