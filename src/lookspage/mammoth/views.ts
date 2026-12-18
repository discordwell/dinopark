export const views = {
  landed: 'The tenth pen · 273 m',
  staked: 'Seven stakes · 273 m',
  herd: 'The steppe · 90 m',
  plots: 'Yesterday · 90 m',
  family: 'Mother and calf · 12 m',
  string: 'Same ground yesterday · 12 m',
  ice: 'The pool · 27 m',
  gates: 'Three gates · 12 m',
  icon: 'Strip · 36 px',
}
export type View = keyof typeof views
export const days = [['staked', 'landed'], ['plots', 'herd'], ['string', 'family']]
