/** The words of the title and of the list of games. */
export const TITLE_WORDS = {
  on: 'Continue',
  others: 'Other games',
  games: 'Saved games',
  fresh: 'New zoo',
  settings: 'Settings',
  left: (ago: string): string => `Saved ${ago}`,
} as const

export const GAMES_WORDS = {
  title: 'Saved games',
  close: 'Back',
  /** Of one kept by a version that said nothing of it. */
  unsaid: { zoo: 'A zoo', island: 'The island', night: 'The island at night' },
  open: 'Open',
  playing: 'Continue',
  out: 'Save to file',
  away: 'Delete',
  sure: 'Delete for good?',
  yes: 'Delete',
  no: 'Keep it',
  empty: 'Empty',
  begin: 'New zoo',
  put: 'Load from file',
  full: '3 saved games at most. Delete one first.',
  notOne: 'Not a Dinopark save.',
  putIn: 'It is here now.',
} as const
