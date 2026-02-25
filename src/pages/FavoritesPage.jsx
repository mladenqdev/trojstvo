import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { useAnalytics } from '../hooks/useAnalytics'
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
  const observerRef = useRef(null)
  const searchTimeoutRef = useRef(null)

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
      setPosts(append ? posts : [])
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
      .select(`
        *,
        user:users(name, avatar_url),
        comments:comments(count)
      `)
      .in('id', postIds)

    if (search.trim()) {
      postsQuery = postsQuery.or(`youtube_title.ilike.%${search}%,content.ilike.%${search}%`)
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

  // Debounced search
  const prevSearchRef = useRef(searchQuery)
  useEffect(() => {
    const prevSearch = prevSearchRef.current
    prevSearchRef.current = searchQuery

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    if (searchQuery.trim()) {
      // User is typing a search - show searching state after debounce
      searchTimeoutRef.current = setTimeout(() => {
        setIsSearching(true)
        fetchFavorites(0, false, searchQuery)
      }, 300)
    } else if (prevSearch.trim()) {
      // User cleared the search - refetch without search
      setPosts([])
      setHasMore(true)
      fetchFavorites(0, false, '')
    }
    // If both are empty, skip (initial fetch handled by sortOrder effect)

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchQuery, fetchFavorites])

  // Subscribe to favorites and comments changes
  useEffect(() => {
    if (!user) return

    const favoritesChannel = supabase
      .channel('favorites')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'favorites',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          // Refetch when favorites change
          fetchFavorites(0, false, searchQuery)
        }
      )
      .subscribe()

    // Subscribe to comment count updates for displayed posts
    const commentsChannel = supabase
      .channel('favorites-comments')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'comments',
        },
        (payload) => {
          const postId = payload.new.post_id
          setPosts(prev =>
            prev.map(post =>
              post.id === postId
                ? { ...post, comments: [{ count: (post.comments?.[0]?.count || 0) + 1 }] }
                : post
            )
          )
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'comments',
        },
        (payload) => {
          const postId = payload.old.post_id
          setPosts(prev =>
            prev.map(post =>
              post.id === postId
                ? { ...post, comments: [{ count: Math.max(0, (post.comments?.[0]?.count || 0) - 1) }] }
                : post
            )
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(favoritesChannel)
      supabase.removeChannel(commentsChannel)
    }
  }, [user, fetchFavorites, searchQuery])

  // Infinite scroll observer
  const lastPostRef = useCallback((node) => {
    if (loading || loadingMore || searchQuery.trim()) return

    if (observerRef.current) observerRef.current.disconnect()

    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore) {
        fetchFavorites(posts.length, true, '')
      }
    })

    if (node) observerRef.current.observe(node)
  }, [loading, loadingMore, hasMore, posts.length, fetchFavorites, searchQuery])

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
          <p className="text-gray-400">Nema rezultata za "{searchQuery}"</p>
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
          <p className="text-gray-400">Nemaš omiljenih objava.</p>
          <p className="text-gray-500 text-sm mt-1">
            Klikni na srce pored objave da je sačuvaš ovde.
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
            <div className="animate-pulse text-gray-400">Učitavanje...</div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Sort dropdown */}
        <div className="relative">
          <select
            value={sortOrder}
            onChange={(e) => {
              trackEvent('sort_change', { direction: e.target.value, page: 'favorites' })
              setSortOrder(e.target.value)
            }}
            className="appearance-none pl-3 pr-8 py-2 bg-dark-card border border-dark-border rounded-lg
                     text-white text-base sm:text-sm focus:border-gray-500 focus:outline-none cursor-pointer"
          >
            <option value="newest">Najnovije</option>
            <option value="oldest">Najstarije</option>
          </select>
          <svg
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {/* Search field */}
        <div className="flex-1 relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              if (e.target.value.trim()) trackEvent('search', { query: e.target.value.trim(), page: 'favorites' })
            }}
            placeholder="Pretraži omiljene..."
            className="w-full pl-10 pr-10 py-2 bg-dark-card border border-dark-border rounded-lg
                     text-white text-base placeholder-gray-500 focus:border-gray-500
                     focus:outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {renderPostsContent()}
    </div>
  )
}
