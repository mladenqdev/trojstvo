import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import AuthorList from '../components/rankings/AuthorList'
import AuthorForm from '../components/rankings/AuthorForm'
import DiscussionThread from '../components/rankings/DiscussionThread'

export default function RankingsPage() {
  const { isAdmin } = useAuth()
  const [showForm, setShowForm] = useState(false)
  const [editingAuthor, setEditingAuthor] = useState(null)

  const handleEdit = (author) => {
    setEditingAuthor(author)
    setShowForm(true)
  }

  const handleFormClose = () => {
    setShowForm(false)
    setEditingAuthor(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Večna Lista</h1>
        {isAdmin && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-white hover:bg-gray-200
                     text-black text-sm font-medium rounded-lg transition-colors"
          >
            {showForm ? 'Otkaži' : '+ Dodaj autora'}
          </button>
        )}
      </div>

      {showForm && isAdmin && (
        <AuthorForm
          author={editingAuthor}
          onClose={handleFormClose}
        />
      )}

      <AuthorList onEdit={isAdmin ? handleEdit : undefined} isAdmin={isAdmin} />

      <div className="pt-6 border-t border-dark-border">
        <h2 className="text-xl font-semibold text-white mb-4">Diskusija</h2>
        <DiscussionThread />
      </div>
    </div>
  )
}
