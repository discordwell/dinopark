/** The pictures of those who write for a quiet month (core/view/partyWords.ts QUIET), beside their letter and their goal: they ask after no animal, whose head would stand there. */
const INK = 'stroke="#123849" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"'
const svg = (body: string): string => `<svg viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`

const PICTURES: Readonly<Record<string, string>> = {
  'The bird counters': svg(`<path ${INK} fill="none" d="M5 28H27M13 24V28M17 24V28"/><path ${INK} fill="#3fa7c9" d="M4 20Q5 10 13 9 15 4 20 5 24 6 24 10L29 12 24 14Q23 23 14 24 8 25 4 20Z"/><path ${INK} fill="#f6c22b" d="M8 18Q13 12 19 16 15 22 8 18Z"/><circle cx="20" cy="9.5" r="1.5" fill="#123849"/>`),
  'A film star': svg(`<path ${INK} fill="#f6c22b" d="M16 3 19.7 11.6 29 12.4 22 18.5 24.1 27.6 16 22.8 7.9 27.6 10 18.5 3 12.4 12.3 11.6Z"/>`),
  'Thirty bad sleepers': svg(`<path ${INK} fill="#f6c22b" d="M22 3A6 6 0 1 0 28 11 5 5 0 0 1 22 3Z"/><path ${INK} fill="#d8574a" d="M4 23V20Q4 17 8 17H25Q28 17 28 20V23Z"/><path ${INK} fill="#fff6e0" d="M6 17V15Q6 13 8 13H13Q15 13 15 15V17Z"/><path ${INK} fill="none" d="M4 11V28M28 21V28M4 23H28"/>`),
}
export const partyPicture = (from: string): string | undefined => PICTURES[from]
