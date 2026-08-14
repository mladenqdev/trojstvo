import { supabase } from './supabase'
import { latToCyr, cyrToLat } from './transliterate'

// Shared select strings so initial fetches and realtime single-row refetches
// can't drift apart.

export const POST_SELECT = `
  *,
  user:users(name, avatar_url),
  comments:comments(count)
`

export const COMMENT_SELECT = `
  *,
  user:users(id, name, avatar_url),
  reactions:reactions(id, emoji, user_id)
`

// Cap for search results (search skips pagination, so it needs a safety net)
export const SEARCH_RESULTS_LIMIT = 50

/**
 * Build the .or() filter for post search, matching both scripts:
 * DB content is mostly Latin while the UI is Cyrillic, so the typed
 * query is searched as-is plus transliterated to the other script.
 */
export function postSearchOrFilter(search) {
  const variants = [...new Set([search, latToCyr(search), cyrToLat(search)])]
  return variants
    .flatMap((v) => [`youtube_title.ilike.%${v}%`, `content.ilike.%${v}%`])
    .join(',')
}

/**
 * Fetch a single post with the standard joined shape
 * (used when a realtime INSERT payload only carries FK ids).
 */
export async function fetchPostById(id) {
  const { data } = await supabase
    .from('posts')
    .select(POST_SELECT)
    .eq('id', id)
    .single()
  return data
}
