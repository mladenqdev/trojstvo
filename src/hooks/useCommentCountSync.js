import { useSupabaseMultiSubscription } from './useSupabaseSubscription'

/**
 * Keeps the comments count on a list of posts in sync with realtime
 * comment INSERT/DELETE events. setPosts is a state setter for an array
 * of posts shaped like { id, comments: [{ count }] }.
 */
export function useCommentCountSync(channelName, setPosts) {
  useSupabaseMultiSubscription(channelName, {
    table: 'comments',
    events: [
      {
        event: 'INSERT',
        handler: (payload) => {
          const postId = payload.new.post_id
          setPosts((prev) =>
            prev.map((post) =>
              post.id === postId
                ? { ...post, comments: [{ count: (post.comments?.[0]?.count || 0) + 1 }] }
                : post
            )
          )
        },
      },
      {
        event: 'DELETE',
        handler: (payload) => {
          const postId = payload.old.post_id
          setPosts((prev) =>
            prev.map((post) =>
              post.id === postId
                ? { ...post, comments: [{ count: Math.max(0, (post.comments?.[0]?.count || 0) - 1) }] }
                : post
            )
          )
        },
      },
    ],
  })
}
