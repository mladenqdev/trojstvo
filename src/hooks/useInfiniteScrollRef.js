import { useRef, useCallback } from 'react'

/**
 * IntersectionObserver-based infinite scroll.
 * Returns a callback ref to attach to the last item in a list;
 * when it becomes visible and hasMore is true, onLoadMore() fires.
 */
export function useInfiniteScrollRef({ disabled = false, hasMore, onLoadMore }) {
  const observerRef = useRef(null)

  return useCallback(
    (node) => {
      if (disabled) return

      if (observerRef.current) observerRef.current.disconnect()

      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          onLoadMore()
        }
      })

      if (node) observerRef.current.observe(node)
    },
    [disabled, hasMore, onLoadMore]
  )
}
