/** Every article there is, by its id: for whoever leads to one. Types only: no file is fetched for it. */
import type { HANDBOOK } from './handbook.ts'
import type { ClosingArticle } from './handbookClosing.ts'
import type { IslandArticle } from './handbookIsland.ts'

export type ArticleId = (typeof HANDBOOK)[number]['articles'][number]['id'] | ClosingArticle | IslandArticle
