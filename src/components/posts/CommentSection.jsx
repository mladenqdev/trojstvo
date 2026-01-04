import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Comment from '../comments/Comment'
import CommentForm from '../comments/CommentForm'

export default function CommentSection({ postId }) {
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchComments = async () => {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          *,
          user:users(id, name, avatar_url),
          reactions:reactions(id, emoji, user_id)
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: true })

      if (!error) {
        setComments(data || [])
      }
      setLoading(false)
    }

    fetchComments()

    // Subscribe to changes
    const channel = supabase
      .channel(`comments:${postId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `post_id=eq.${postId}`,
        },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const { data } = await supabase
              .from('comments')
              .select(`
                *,
                user:users(id, name, avatar_url),
                reactions:reactions(id, emoji, user_id)
              `)
              .eq('id', payload.new.id)
              .single()

            if (data) {
              setComments(prev => [...prev, data])
            }
          } else if (payload.eventType === 'DELETE') {
            setComments(prev => prev.filter(c => c.id !== payload.old.id))
          } else if (payload.eventType === 'UPDATE') {
            setComments(prev =>
              prev.map(c => c.id === payload.new.id ? { ...c, ...payload.new } : c)
            )
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [postId])

  if (loading) {
    return (
      <div className="px-4 py-3 border-t border-dark-border">
        <div className="animate-pulse space-y-3">
          <div className="h-12 bg-dark-border rounded" />
          <div className="h-12 bg-dark-border rounded" />
        </div>
      </div>
    )
  }

  return (
    <div className="border-t border-dark-border">
      <div className="px-4 py-3 space-y-3">
        {comments.map((comment) => (
          <Comment key={comment.id} comment={comment} postId={postId} />
        ))}
      </div>
      <CommentForm postId={postId} />
    </div>
  )
}
