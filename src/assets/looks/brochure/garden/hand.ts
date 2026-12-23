/** The hand the garden is drawn by: two were asked, and `&hand=a` shows the other while they are compared. */
import { garden as a } from './a/index.ts'
import { garden as b } from './b/index.ts'

export const garden = typeof location !== 'undefined' && new URLSearchParams(location.search).get('hand') === 'a' ? a : b
