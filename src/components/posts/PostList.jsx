import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { POST_SELECT, SEARCH_RESULTS_LIMIT, fetchPostById, postSearchOrFilter } from '../../lib/queries'
import { useAuth } from '../../context/AuthContext'
import { useSupabaseSubscription, useSupabaseMultiSubscription } from '../../hooks/useSupabaseSubscription'
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch'
import { useInfiniteScrollRef } from '../../hooks/useInfiniteScrollRef'
import { useCommentCountSync } from '../../hooks/useCommentCountSync'
import PostCard from './PostCard'

const POSTS_PER_PAGE = 10

export default function PostList({ searchQuery = '', sortOrder = 'newest', targetPostId = null, openCommentsForPost = null, onTargetPostHandled }) {
  const { user } = useAuth()
  const [posts, setPosts] = useState([])
  const [favorites, setFavorites] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [isSearching, setIsSearching] = useState(false)
  const [highlightedPostId, setHighlightedPostId] = useState(null)
  const postRefs = useRef({})

  const fetchPosts = useCallback(async (offset = 0, append = false, search = '') => {
    if (offset === 0) setLoading(true)
    else setLoadingMore(true)

    let query = supabase
      .from('posts')
      .select(POST_SELECT)
      .order('created_at', { ascending: sortOrder === 'oldest' })

    if (search.trim()) {
      // Search skips pagination but is capped as a safety net
      query = query
        .or(postSearchOrFilter(search))
        .limit(SEARCH_RESULTS_LIMIT)
    } else {
      query = query.range(offset, offset + POSTS_PER_PAGE - 1)
    }

    const { data, error } = await query

    if (!error) {
      if (append) {
        setPosts(prev => [...prev, ...(data || [])])
      } else {
        setPosts(data || [])
      }
      setHasMore(!search.trim() && (data || []).length === POSTS_PER_PAGE)
    }
    setLoading(false)
    setLoadingMore(false)
    setIsSearching(false)
  }, [sortOrder])

  // Fetch user's favorites once
  useEffect(() => {
    if (!user) return

    const fetchFavorites = async () => {
      const { data } = await supabase
        .from('favorites')
        .select('post_id')
        .eq('user_id', user.id)

      if (data) {
        setFavorites(new Set(data.map(f => f.post_id)))
      }
    }

    fetchFavorites()
  }, [user])

  // Keep favorites set in sync (DELETE payloads don't carry post_id, so refetch)
  useSupabaseMultiSubscription('user-favorites', {
    table: 'favorites',
    enabled: !!user,
    events: [
      {
        event: 'INSERT',
        filter: `user_id=eq.${user?.id}`,
        handler: (payload) => {
          setFavorites(prev => new Set([...prev, payload.new.post_id]))
        },
      },
      {
        event: 'DELETE',
        filter: `user_id=eq.${user?.id}`,
        handler: async () => {
          const { data } = await supabase
            .from('favorites')
            .select('post_id')
            .eq('user_id', user.id)
          if (data) {
            setFavorites(new Set(data.map(f => f.post_id)))
          }
        },
      },
    ],
  }, [user?.id])

  // Fetch on mount and when sort order changes (only when not searching)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setPosts([])
      setHasMore(true)
      fetchPosts(0, false, '')
    }
  }, [sortOrder, fetchPosts]) // Note: searchQuery intentionally excluded to avoid double-fetch

  // Handle navigation to a specific post (from notifications)
  useEffect(() => {
    if (!targetPostId || loading) return

    const scrollToPost = (postId) => {
      setTimeout(() => {
        postRefs.current[postId]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        })
        setHighlightedPostId(postId)
        setTimeout(() => setHighlightedPostId(null), 2000)
      }, 100)
    }

    const handleTargetPost = async () => {
      const existingPost = posts.find(p => p.id === targetPostId)

      if (existingPost) {
        scrollToPost(targetPostId)
      } else {
        const data = await fetchPostById(targetPostId)
        if (data) {
          setPosts(prev => [data, ...prev.filter(p => p.id !== targetPostId)])
          scrollToPost(targetPostId)
        }
      }

      onTargetPostHandled?.()
    }

    handleTargetPost()
  }, [targetPostId, loading, posts, onTargetPostHandled])

  // Debounced search (skeleton shows immediately, fetch fires after delay)
  useDebouncedSearch(searchQuery, {
    onTyping: () => setIsSearching(true),
    onSearch: (q) => fetchPosts(0, false, q),
    onClear: () => {
      setPosts([])
      setHasMore(true)
      fetchPosts(0, false, '')
    },
  })

  // Live post changes
  const handlePostChange = useCallback(async (payload) => {
    if (payload.eventType === 'INSERT') {
      const data = await fetchPostById(payload.new.id)
      if (data) {
        // Add to beginning for newest, end for oldest
        setPosts(prev => sortOrder === 'newest' ? [data, ...prev] : [...prev, data])
      }
    } else if (payload.eventType === 'UPDATE') {
      setPosts(prev =>
        prev.map(post =>
          post.id === payload.new.id ? { ...post, ...payload.new } : post
        )
      )
    } else if (payload.eventType === 'DELETE') {
      setPosts(prev => prev.filter(post => post.id !== payload.old.id))
    }
  }, [sortOrder])

  useSupabaseSubscription('posts', {
    table: 'posts',
    onChange: handlePostChange,
  }, [handlePostChange])

  // Single subscription for all comment count updates (instead of per-PostCard)
  useCommentCountSync('all-comments', setPosts)

  // Infinite scroll (disabled during search)
  const lastPostRef = useInfiniteScrollRef({
    disabled: loading || loadingMore || !!searchQuery.trim(),
    hasMore,
    onLoadMore: () => fetchPosts(posts.length, true, ''),
  })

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
        <p className="text-gray-400">Нема објава. Буди први који ће нешто поделити!</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {posts.map((post, index) => (
        <div
          key={post.id}
          ref={(el) => {
            postRefs.current[post.id] = el
            if (index === posts.length - 1) lastPostRef(el)
          }}
          className={`transition-all duration-500 rounded-lg ${
            highlightedPostId === post.id
              ? 'ring-2 ring-white ring-opacity-50'
              : ''
          }`}
        >
          <PostCard post={post} initialFavorite={favorites.has(post.id)} initialShowComments={openCommentsForPost === post.id} />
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
