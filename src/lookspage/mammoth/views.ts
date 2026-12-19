export const views = {
  landed: 'The tenth pen · 273 m',
  staked: 'Seven stakes · 273 m',
  herd: 'The steppe · 90 m',
  elbow: 'Five parts · 90 m',
  trio: 'Three parts · 69 m',
  solo: 'One part · 40 m',
  plots: 'Yesterday · 90 m',
  family: 'Mother and calf · 12 m',
  string: 'Same ground yesterday · 12 m',
  ice: 'The pool · 27 m',
  gates: 'Three gates · 12 m',
  icon: 'Two prints · 36 px',
  ribbon: 'Two parts left · 36 px',
  seal: 'Last card · 62 px at 1.5×',
}
export type View = keyof typeof views
export const days = [['staked', 'landed'], ['plots', 'herd'], ['string', 'family'], ['ribbon', 'elbow']]
