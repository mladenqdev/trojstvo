import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAnalytics } from '../hooks/useAnalytics'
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
          <div className="relative">
            <select
              value={sortOrder}
              onChange={(e) => {
                trackEvent('sort_change', { direction: e.target.value, page: 'home' })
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
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex-1 sm:flex-none sm:order-last px-4 py-2 bg-white hover:bg-gray-200
                     text-black text-base sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            {showForm ? 'Otkaži' : '+ Nova objava'}
          </button>
        </div>
        {/* Search field - full width on mobile, in row on desktop */}
        <div className="flex-1 relative order-last sm:order-none">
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
              if (e.target.value.trim()) trackEvent('search', { query: e.target.value.trim(), page: 'home' })
            }}
            placeholder="Pretraži objave..."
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
