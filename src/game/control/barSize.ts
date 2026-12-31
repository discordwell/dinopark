/**
 * How large the bar and each thing on it is: by the window, the size the player reads words at, and how many teams there are, and by nothing that is written on it. A card had been as wide as its words, and all of the bar
 * was then drawn smaller till it fitted: as five teams were sent STUN slid to where LETHAL had stood, under the hand (2026-12-31).
 */
/**
 * In pixels at 720 high. `least`: where a card's lines still stand whole; `truck`: from where there is room for its picture beside them. Down a card: its edge and what is free in it, the team's name, two lines of what it is
 * about, and the number.
 */
export const BAR = { high: 104, pad: 14, over: 9, gap: 8, gun: 118, clear: 236, card: { least: 142, most: 244, truck: 200, free: 6, name: 17, line: 14.5, number: 23 } } as const
/** What stands at the right of the cards: the two guns in one frame, the button that clears, and the gaps. */
const REST = 2 * BAR.pad + 2 * BAR.gun + 2 + BAR.clear + 2 * BAR.gap

/** `u`: pixels to one of 720 high as the rest of the screen has them. Gives the bar's own, and a card's width in those. */
export function barSize(width: number, u: number, teams: number): { readonly u: number; readonly card: number } {
  const own = Math.min(u, width / (REST + teams * (BAR.card.least + BAR.gap)))
  return { u: own, card: Math.min(BAR.card.most, (width / own - REST) / teams - BAR.gap) }
}
