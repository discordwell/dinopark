export const views = {
  morning: 'Opening',
  whole: 'Opening · whole',
  'morning-wide': 'Full island',
  'whole-wide': 'Full island · whole',
  'morning-gate': 'Gate',
  'whole-gate': 'Gate · whole',
  'morning-rail': 'Rails',
  'whole-rail': 'Rails · whole',
  'morning-crew': 'Work site',
  'whole-crew': 'Work site · whole',
  'station': 'Stations · opening',
  'station-near': 'Stations · doors',
  palette: 'Palette · 36 px',
  panels: 'With builder panels',
}
export type View = keyof typeof views
