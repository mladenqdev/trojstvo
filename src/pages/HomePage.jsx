import { useState } from 'react'
import PostList from '../components/posts/PostList'
import PostForm from '../components/posts/PostForm'

export default function HomePage() {
  const [showForm, setShowForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="relative">
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="appearance-none pl-3 pr-8 py-2 bg-dark-card border border-dark-border rounded-lg
                     text-white text-sm focus:border-gray-500 focus:outline-none cursor-pointer"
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
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pretraži objave..."
            className="w-full pl-10 pr-4 py-2 bg-dark-card border border-dark-border rounded-lg
                     text-white text-sm placeholder-gray-500 focus:border-gray-500
                     focus:outline-none"
          />
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-white hover:bg-gray-200
                   text-black text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
        >
          {showForm ? 'Otkaži' : '+ Nova objava'}
        </button>
      </div>

      {showForm && (
        <PostForm onSuccess={() => setShowForm(false)} />
      )}

      <PostList searchQuery={searchQuery} sortOrder={sortOrder} />
    </div>
  )
}
