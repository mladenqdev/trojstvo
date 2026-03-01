import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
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
  const observerRef = useRef(null)
  const searchTimeoutRef = useRef(null)
  const postRefs = useRef({})

  const fetchPosts = useCallback(async (offset = 0, append = false, search = '') => {
    if (offset === 0) setLoading(true)
    else setLoadingMore(true)

    let query = supabase
      .from('posts')
      .select(`
        *,
        user:users(name, avatar_url),
        comments:comments(count)
      `)
      .order('created_at', { ascending: sortOrder === 'oldest' })

    // Add search filter if searching
    if (search.trim()) {
      query = query.or(`youtube_title.ilike.%${search}%,content.ilike.%${search}%`)
    }

    // Only paginate when not searching
    if (!search.trim()) {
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

    // Subscribe to favorites changes
    const channel = supabase
      .channel('user-favorites')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'favorites',
          filter: `user_id=eq.${user.id}`
        },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            setFavorites(prev => new Set([...prev, payload.new.post_id]))
          } else if (payload.eventType === 'DELETE') {
            // Supabase doesn't send post_id in DELETE payload, so refetch
            const { data } = await supabase
              .from('favorites')
              .select('post_id')
              .eq('user_id', user.id)
            if (data) {
              setFavorites(new Set(data.map(f => f.post_id)))
            }
          }
        }
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [user])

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

    const handleTargetPost = async () => {
      // Check if post is already loaded
      const existingPost = posts.find(p => p.id === targetPostId)

      if (existingPost) {
        // Scroll to it and highlight
        setTimeout(() => {
          postRefs.current[targetPostId]?.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          })
          setHighlightedPostId(targetPostId)
          // Remove highlight after 2 seconds
          setTimeout(() => setHighlightedPostId(null), 2000)
        }, 100)
      } else {
        // Fetch the specific post and add it at the top
        const { data } = await supabase
          .from('posts')
          .select(`
            *,
            user:users(name, avatar_url),
            comments:comments(count)
          `)
          .eq('id', targetPostId)
          .single()

        if (data) {
          setPosts(prev => [data, ...prev.filter(p => p.id !== targetPostId)])
          setTimeout(() => {
            postRefs.current[targetPostId]?.scrollIntoView({
              behavior: 'smooth',
              block: 'center'
            })
            setHighlightedPostId(targetPostId)
            setTimeout(() => setHighlightedPostId(null), 2000)
          }, 100)
        }
      }

      onTargetPostHandled?.()
    }

    handleTargetPost()
  }, [targetPostId, loading, posts, onTargetPostHandled])

  // Debounced search
  const prevSearchRef = useRef(searchQuery)
  useEffect(() => {
    const prevSearch = prevSearchRef.current
    prevSearchRef.current = searchQuery

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    if (searchQuery.trim()) {
      // User is typing a search
      setIsSearching(true)
      searchTimeoutRef.current = setTimeout(() => {
        fetchPosts(0, false, searchQuery)
      }, 300)
    } else if (prevSearch.trim()) {
      // User cleared the search - refetch without search
      setPosts([])
      setHasMore(true)
      fetchPosts(0, false, '')
    }
    // If both are empty, skip (initial fetch handled by sortOrder effect)

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchQuery, fetchPosts])

  // Subscribe to posts and comments changes (consolidated to reduce subscription overhead)
  useEffect(() => {
    const postsChannel = supabase
      .channel('posts')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'posts',
        },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const { data } = await supabase
              .from('posts')
              .select(`
                *,
                user:users(name, avatar_url),
                comments:comments(count)
              `)
              .eq('id', payload.new.id)
              .single()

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
        }
      )
      .subscribe()

    // Single subscription for all comment count updates (instead of per-PostCard)
    const commentsChannel = supabase
      .channel('all-comments')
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
      supabase.removeChannel(postsChannel)
      supabase.removeChannel(commentsChannel)
    }
  }, [sortOrder])

  // Infinite scroll observer (disabled during search)
  const lastPostRef = useCallback((node) => {
    if (loading || loadingMore || searchQuery.trim()) return

    if (observerRef.current) observerRef.current.disconnect()

    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore) {
        fetchPosts(posts.length, true, '')
      }
    })

    if (node) observerRef.current.observe(node)
  }, [loading, loadingMore, hasMore, posts.length, fetchPosts, searchQuery])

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
        <p className="text-gray-400">Nema objava. Budi prvi koji će nešto podeliti!</p>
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
          <div className="animate-pulse text-gray-400">Učitavanje...</div>
        </div>
      )}
    </div>
  )
}
