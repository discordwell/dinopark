/** The words of the title and of the list of games. */
export const TITLE_WORDS = {
  on: 'Go on',
  others: 'Other games',
  games: 'Your games',
  fresh: 'New zoo',
  settings: 'Settings',
  left: (ago: string): string => `Left ${ago}`,
} as const

export const GAMES_WORDS = {
  title: 'Your games',
  close: 'Back',
  /** Of one kept by a version that said nothing of it. */
  unsaid: { zoo: 'A zoo', island: 'The island', night: 'The island, by night' },
  open: 'Open',
  playing: 'This one',
  out: 'Save as a file',
  away: 'Throw away',
  sure: 'Throw it away for good?',
  yes: 'Yes, throw it away',
  no: 'Keep it',
  empty: 'Nothing here yet',
  begin: 'Begin a new zoo',
  put: 'Put in a file',
  full: 'All three places are taken. Throw one away to begin a new zoo, or save it as a file first.',
  notOne: 'That file holds no Dinopark game.',
  putIn: 'It is here. Open it when you like.',
} as const
