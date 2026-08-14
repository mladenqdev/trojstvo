import { formatDistanceToNow } from 'date-fns'
import { sr } from 'date-fns/locale'

/**
 * Relative time in Serbian, e.g. "pre 5 minuta"
 */
export function formatRelativeTime(date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: sr })
}
