import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import PostCard from './PostCard'

const POSTS_PER_PAGE = 10

export default function PostList({ searchQuery = '', sortOrder = 'newest' }) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const observerRef = useRef(null)

  // Filter posts based on search query
  const filteredPosts = useMemo(() => {
    if (!searchQuery.trim()) return posts

    const query = searchQuery.toLowerCase()
    return posts.filter(post => {
      const title = (post.youtube_title || '').toLowerCase()
      const content = (post.content || '').toLowerCase()
      return title.includes(query) || content.includes(query)
    })
  }, [posts, searchQuery])

  const fetchPosts = useCallback(async (offset = 0, append = false) => {
    if (offset === 0) setLoading(true)
    else setLoadingMore(true)

    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        user:users(name, avatar_url),
        comments:comments(count)
      `)
      .order('created_at', { ascending: sortOrder === 'oldest' })
      .range(offset, offset + POSTS_PER_PAGE - 1)

    if (!error) {
      if (append) {
        setPosts(prev => [...prev, ...(data || [])])
      } else {
        setPosts(data || [])
      }
      setHasMore((data || []).length === POSTS_PER_PAGE)
    }
    setLoading(false)
    setLoadingMore(false)
  }, [sortOrder])

  // Fetch when sort order changes
  useEffect(() => {
    setPosts([])
    setHasMore(true)
    fetchPosts(0, false)
  }, [sortOrder, fetchPosts])

  // Subscribe to changes
  useEffect(() => {
    const channel = supabase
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

    return () => {
      supabase.removeChannel(channel)
    }
  }, [sortOrder])

  // Infinite scroll observer
  const lastPostRef = useCallback((node) => {
    if (loading || loadingMore || searchQuery.trim()) return

    if (observerRef.current) observerRef.current.disconnect()

    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore) {
        fetchPosts(posts.length, true)
      }
    })

    if (node) observerRef.current.observe(node)
  }, [loading, loadingMore, hasMore, posts.length, fetchPosts, searchQuery])

  if (loading) {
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

  if (posts.length === 0) {
    return (
      <div className="bg-dark-card rounded-lg p-8 text-center">
        <p className="text-gray-400">Nema objava. Budi prvi koji će nešto podeliti!</p>
      </div>
    )
  }

  if (filteredPosts.length === 0) {
    return (
      <div className="bg-dark-card rounded-lg p-8 text-center">
        <p className="text-gray-400">Nema rezultata za "{searchQuery}"</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {filteredPosts.map((post, index) => (
        <div
          key={post.id}
          ref={index === filteredPosts.length - 1 ? lastPostRef : null}
        >
          <PostCard post={post} />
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
