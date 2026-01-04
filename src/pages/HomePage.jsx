import { useState } from 'react'
import PostList from '../components/posts/PostList'
import PostForm from '../components/posts/PostForm'

export default function HomePage() {
  const [showForm, setShowForm] = useState(false)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Početna</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-accent-primary hover:bg-accent-secondary
                   text-white text-sm font-medium rounded-lg transition-colors"
        >
          {showForm ? 'Otkaži' : '+ Nova objava'}
        </button>
      </div>

      {showForm && (
        <PostForm onSuccess={() => setShowForm(false)} />
      )}

      <PostList />
    </div>
  )
}
