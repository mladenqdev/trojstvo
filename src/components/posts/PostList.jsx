import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../../lib/supabase'
import PostCard from './PostCard'

export default function PostList({ searchQuery = '' }) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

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

  useEffect(() => {
    const fetchPosts = async () => {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          user:users(name, avatar_url),
          comments:comments(count)
        `)
        .order('created_at', { ascending: false })

      if (!error) {
        setPosts(data || [])
      }
      setLoading(false)
    }

    fetchPosts()

    // Subscribe to new posts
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
              setPosts(prev => [data, ...prev])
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
  }, [])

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
      {filteredPosts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  )
}
