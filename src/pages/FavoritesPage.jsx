import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { POST_SELECT, SEARCH_RESULTS_LIMIT, postSearchOrFilter } from '../lib/queries'
import { useAnalytics } from '../hooks/useAnalytics'
import { useSupabaseSubscription } from '../hooks/useSupabaseSubscription'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'
import { useInfiniteScrollRef } from '../hooks/useInfiniteScrollRef'
import { useCommentCountSync } from '../hooks/useCommentCountSync'
import { SortSelect, SearchInput } from '../components/posts/FeedControls'
import PostCard from '../components/posts/PostCard'

const POSTS_PER_PAGE = 10

export default function FavoritesPage() {
  const { user } = useAuth()
  const { trackEvent } = useAnalytics()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')
  const [isSearching, setIsSearching] = useState(false)

  const fetchFavorites = useCallback(async (offset = 0, append = false, search = '', isInitialLoad = false) => {
    if (!user) return

    // Only show full loading skeleton on initial page load, not during search
    if (isInitialLoad) setLoading(true)
    else if (offset > 0) setLoadingMore(true)

    // First get favorite post IDs
    let favQuery = supabase
      .from('favorites')
      .select('post_id, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: sortOrder === 'oldest' })

    if (!search.trim()) {
      favQuery = favQuery.range(offset, offset + POSTS_PER_PAGE - 1)
    }

    const { data: favoritesData, error: favError } = await favQuery

    if (favError || !favoritesData?.length) {
      setPosts(prev => (append ? prev : []))
      setHasMore(false)
      setLoading(false)
      setLoadingMore(false)
      setIsSearching(false)
      return
    }

    const postIds = favoritesData.map(f => f.post_id)

    // Then fetch posts
    let postsQuery = supabase
      .from('posts')
      .select(POST_SELECT)
      .in('id', postIds)

    if (search.trim()) {
      postsQuery = postsQuery
        .or(postSearchOrFilter(search))
        .limit(SEARCH_RESULTS_LIMIT)
    }

    const { data: postsData, error: postsError } = await postsQuery

    if (postsError) {
      setLoading(false)
      setLoadingMore(false)
      setIsSearching(false)
      return
    }

    // Sort posts to match favorites order
    const postsMap = new Map(postsData?.map(p => [p.id, p]) || [])
    const orderedPosts = postIds
      .map(id => postsMap.get(id))
      .filter(Boolean)

    if (append) {
      setPosts(prev => [...prev, ...orderedPosts])
    } else {
      setPosts(orderedPosts)
    }

    setHasMore(!search.trim() && (favoritesData || []).length === POSTS_PER_PAGE)
    setLoading(false)
    setLoadingMore(false)
    setIsSearching(false)
  }, [user, sortOrder])

  // Fetch on mount and when sort order changes (only when not searching)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setPosts([])
      setHasMore(true)
      fetchFavorites(0, false, '', true) // isInitialLoad = true
    }
  }, [sortOrder, fetchFavorites]) // Note: searchQuery intentionally excluded to avoid double-fetch

  // Debounced search (skeleton shows immediately, fetch fires after delay)
  useDebouncedSearch(searchQuery, {
    onTyping: () => setIsSearching(true),
    onSearch: (q) => fetchFavorites(0, false, q),
    onClear: () => {
      setPosts([])
      setHasMore(true)
      fetchFavorites(0, false, '')
    },
  })

  // Any favorites change for this user → refetch the list
  useSupabaseSubscription('favorites', {
    table: 'favorites',
    filter: `user_id=eq.${user?.id}`,
    enabled: !!user,
    onChange: () => fetchFavorites(0, false, searchQuery),
  }, [user?.id, fetchFavorites, searchQuery])

  // Keep comment counts in sync for displayed posts
  useCommentCountSync('favorites-comments', setPosts)

  // Infinite scroll (disabled during search)
  const lastPostRef = useInfiniteScrollRef({
    disabled: loading || loadingMore || !!searchQuery.trim(),
    hasMore,
    onLoadMore: () => fetchFavorites(posts.length, true, ''),
  })

  const renderPostsContent = () => {
    // Show skeleton during loading or searching
    if (loading || isSearching) {
      return (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-dark-card rounded-lg p-4 animate-pulse">
              <div className="h-4 bg-dark-border rounded w-1/4 mb-3" />
              <div className="h-32 bg-dark-border rounded mb-3" />
              <div className="h-4 bg-dark-border rounded w-3/4" />
            </div>
          ))}
        </div>
      )
    }

    if (posts.length === 0 && searchQuery.trim()) {
      return (
        <div className="bg-dark-card rounded-lg p-8 text-center">
          <p className="text-gray-400">Нема резултата за "{searchQuery}"</p>
        </div>
      )
    }

    if (posts.length === 0) {
      return (
        <div className="bg-dark-card rounded-lg p-8 text-center">
          <svg
            className="w-12 h-12 text-gray-600 mx-auto mb-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
          <p className="text-gray-400">Немаш омиљених објава.</p>
          <p className="text-gray-500 text-sm mt-1">
            Кликни на срце поред објаве да је сачуваш овде.
          </p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {posts.map((post, index) => (
          <div
            key={post.id}
            ref={index === posts.length - 1 ? lastPostRef : null}
          >
            <PostCard
              post={post}
              initialFavorite={true}
              onUnfavorite={(postId) => setPosts(prev => prev.filter(p => p.id !== postId))}
            />
          </div>
        ))}
        {loadingMore && (
          <div className="flex justify-center py-4">
            <div className="animate-pulse text-gray-400">Учитавање...</div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 sm:gap-4">
        <SortSelect
          value={sortOrder}
          onChange={(value) => {
            trackEvent('sort_change', { direction: value, page: 'favorites' })
            setSortOrder(value)
          }}
        />
        <SearchInput
          value={searchQuery}
          onChange={(value) => {
            setSearchQuery(value)
            if (value.trim()) trackEvent('search', { query: value.trim(), page: 'favorites' })
          }}
          placeholder="Претражи омиљене..."
        />
      </div>

      {renderPostsContent()}
    </div>
  )
}
