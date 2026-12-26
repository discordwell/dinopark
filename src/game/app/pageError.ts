/**
 * Whether an error the window reports is one of the game's. The browser reports there too that a ResizeObserver's answer came a frame late ("ResizeObserver loop
 * completed with undelivered notifications", "ResizeObserver loop limit exceeded"): nothing has thrown and nothing has stopped. day-5, 2026-12-26, had the bar for it
 * over the letter at the top from the leaving of the town to the island's third day.
 */
export const isTheGames = (e: { readonly error?: unknown; readonly message: string }): boolean => e.error instanceof Error || !e.message.startsWith('ResizeObserver loop')
