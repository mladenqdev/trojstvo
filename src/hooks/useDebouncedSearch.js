import { useEffect, useRef } from 'react'

/**
 * Debounced search effect shared by the post feeds.
 *
 * - While the user types a non-empty query: onTyping() fires immediately
 *   (e.g. to show a skeleton), onSearch(query) fires after the delay.
 * - When the query is cleared after being non-empty: onClear() fires immediately.
 * - When both previous and current query are empty nothing happens
 *   (initial fetch is owned by the caller's own effect).
 */
export function useDebouncedSearch(searchQuery, { onTyping, onSearch, onClear }, delay = 300) {
  const prevSearchRef = useRef(searchQuery)
  const timeoutRef = useRef(null)
  const handlersRef = useRef({ onTyping, onSearch, onClear })
  handlersRef.current = { onTyping, onSearch, onClear }

  useEffect(() => {
    const prevSearch = prevSearchRef.current
    prevSearchRef.current = searchQuery

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    if (searchQuery.trim()) {
      handlersRef.current.onTyping?.()
      timeoutRef.current = setTimeout(() => {
        handlersRef.current.onSearch(searchQuery)
      }, delay)
    } else if (prevSearch.trim()) {
      handlersRef.current.onClear()
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [searchQuery, delay])
}
