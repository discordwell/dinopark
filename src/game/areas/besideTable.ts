/**
 * Where the view goes for a thing that was pressed in a list that stays open at the window's left (moneyTable.ts): so that it stands between the list and the card that opens at its right, under
 * neither (the coordinator, 2026-12-29). Where the window has no room for all three, or the thing is as large as a zone, the list goes. No page in it.
 */

/** In pixels of the window: its size, what the list takes at the left, and the card at the right of the thing. */
export interface Room { readonly w: number; readonly h: number; readonly list: number; readonly card: number }
/** Metres, x east and z south. */
export interface Ground { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }

/** Half the view's height, metres, up to which a thing is still seen for what it is; and the air left round it. */
const MOST = 240, AIR = 1.06
/** `near`: half the view's height for a thing that has room. `list`: it can stay. */
export function viewBeside(of: Ground, room: Room, near: number): { readonly x: number; readonly z: number; readonly half: number; readonly list: boolean } {
  const x = (of.x0 + of.x1) / 2, z = (of.z0 + of.z1) / 2, wide = (of.x1 - of.x0 + of.z1 - of.z0) * Math.SQRT1_2
  const at = (list: number): { readonly x: number; readonly z: number; readonly half: number; readonly fits: boolean } => {
    const free = room.w - list - room.card, needs = free <= 0 ? Infinity : Math.max(near, ((wide * room.h) / (2 * free)) * AIR), half = Math.min(MOST, needs)
    // To the page's right is east and north: so far from its middle is the middle of what is free.
    const off = ((list + free / 2 - room.w / 2) * 2 * half * Math.SQRT1_2) / room.h
    return { x: x - off, z: z + off, half, fits: needs <= MOST }
  }
  const beside = at(room.list), { fits, ...to } = beside.fits ? beside : at(0)
  return { ...to, list: beside.fits }
}
