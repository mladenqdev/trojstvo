import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAnalytics } from '../hooks/useAnalytics'
import { SortSelect, SearchInput } from '../components/posts/FeedControls'
import PostList from '../components/posts/PostList'
import PostForm from '../components/posts/PostForm'

export default function HomePage() {
  const { trackEvent } = useAnalytics()
  const [searchParams, setSearchParams] = useSearchParams()
  const [showForm, setShowForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')
  const [targetPostId, setTargetPostId] = useState(null)
  const [openCommentsForPost, setOpenCommentsForPost] = useState(null)

  // Handle ?post= query parameter for notification navigation
  useEffect(() => {
    const postId = searchParams.get('post')
    if (postId) {
      setTargetPostId(postId)
      if (searchParams.get('comments') === 'open') {
        setOpenCommentsForPost(postId)
      }
      // Clear the query param from URL after reading it
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const handleTargetPostHandled = () => {
    setTargetPostId(null)
    // Delay clearing openCommentsForPost so PostCard has time to react
    setTimeout(() => setOpenCommentsForPost(null), 500)
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3 sm:space-y-0 sm:flex sm:items-center sm:gap-4">
        {/* Sort and New Post button row */}
        <div className="flex items-center gap-2 sm:gap-4 sm:contents">
          <SortSelect
            value={sortOrder}
            onChange={(value) => {
              trackEvent('sort_change', { direction: value, page: 'home' })
              setSortOrder(value)
            }}
          />
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex-1 sm:flex-none sm:order-last px-4 py-2 bg-white hover:bg-gray-200
                     text-black text-base sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            {showForm ? 'Откажи' : '+ Нова објава'}
          </button>
        </div>
        {/* Search field - full width on mobile, in row on desktop */}
        <SearchInput
          value={searchQuery}
          onChange={(value) => {
            setSearchQuery(value)
            if (value.trim()) trackEvent('search', { query: value.trim(), page: 'home' })
          }}
          placeholder="Претражи објаве..."
          className="flex-1 relative order-last sm:order-none"
        />
      </div>

      {showForm && (
        <PostForm onSuccess={() => setShowForm(false)} />
      )}

      <PostList
        searchQuery={searchQuery}
        sortOrder={sortOrder}
        targetPostId={targetPostId}
        openCommentsForPost={openCommentsForPost}
        onTargetPostHandled={handleTargetPostHandled}
      />
    </div>
  )
}
