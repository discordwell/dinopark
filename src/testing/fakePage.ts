/** Tests only: a page of nothing, for what hangs signs on one (frontSeat.ts). */
import { vi } from 'vitest'

export function fakePage(): { readonly overlay: HTMLElement; readonly canvas: HTMLCanvasElement } {
  const el = (): Record<string, unknown> => {
    const names = new Set<string>(), inside = new Map<string, unknown>()
    return {
      style: {}, append() {}, remove() {}, addEventListener() {}, removeEventListener() {}, textContent: '',
      classList: { add: (n: string) => names.add(n), remove: (n: string) => names.delete(n), contains: (n: string) => names.has(n), toggle: (n: string, on: boolean) => (on ? names.add(n) : names.delete(n)) },
      querySelector(s: string) { if (!inside.has(s)) inside.set(s, el()); return inside.get(s) },
    }
  }
  vi.stubGlobal('document', { createElement: el, documentElement: el(), body: el(), addEventListener() {}, removeEventListener() {}, pointerLockElement: null, hasFocus: () => true })
  vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('innerHeight', 720)
  return { overlay: el() as unknown as HTMLElement, canvas: el() as unknown as HTMLCanvasElement }
}
