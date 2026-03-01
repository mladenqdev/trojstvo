import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import Comment from '../comments/Comment'
import CommentForm from '../comments/CommentForm'

export default function CommentSection({ postId, postUserId, onCommentDeleted, onCountSync }) {
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const commentsRef = useRef([])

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
        const fetchedComments = data || []
        setComments(fetchedComments)
        commentsRef.current = fetchedComments
        // Sync actual count with parent to fix any drift
        onCountSync?.(fetchedComments.length)
      }
      setLoading(false)
    }

    fetchComments()

    // Subscribe to changes - using global channel with local filtering for reliability
    const channel = supabase
      .channel(`comments-${postId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
        },
        async (payload) => {
          // For DELETE, Supabase only sends the id - so we just try to remove it
          // For INSERT/UPDATE, we filter by post_id
          if (payload.eventType === 'DELETE') {
            const deletedId = payload.old.id
            // Check existence using ref (outside setState to avoid StrictMode double-trigger)
            const existed = commentsRef.current.some(c => c.id === deletedId)
            if (existed) {
              commentsRef.current = commentsRef.current.filter(c => c.id !== deletedId)
              onCommentDeleted?.()
            }
            setComments(prev => prev.filter(c => c.id !== deletedId))
            return
          }

          // Filter for this post's comments
          if (payload.new?.post_id !== postId) return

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
              // Avoid duplicates
              if (!commentsRef.current.some(c => c.id === data.id)) {
                commentsRef.current = [...commentsRef.current, data]
              }
              setComments(prev => {
                if (prev.some(c => c.id === data.id)) return prev
                return [...prev, data]
              })
            }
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
      {comments.length > 0 && (
        <div className="px-4 py-3 space-y-3">
          {comments.map((comment) => (
            <Comment key={comment.id} comment={comment} postId={postId} />
          ))}
        </div>
      )}
      <CommentForm postId={postId} postUserId={postUserId} />
    </div>
  )
}
