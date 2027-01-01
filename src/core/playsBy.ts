/** Where a scripted player's whole game comes from: it is played, but in the tests, where another test file may have left it (testing/playsKept.ts). */
type Keeps = <T>(what: 'zoo' | 'isle', of: readonly unknown[], play: () => T) => T
let keeps: Keeps | null = null
export const keepPlaysBy = (by: Keeps): void => { keeps = by }
/** `of`: all it depends on, in values that can be written down. */
export const played: Keeps = (what, of, play) => (keeps ? keeps(what, of, play) : play())
