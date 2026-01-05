import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import AuthorList from '../components/rankings/AuthorList'
import AuthorForm from '../components/rankings/AuthorForm'
import DiscussionThread from '../components/rankings/DiscussionThread'

export default function RankingsPage() {
  const { isAdmin } = useAuth()
  const [showForm, setShowForm] = useState(false)
  const [editingAuthor, setEditingAuthor] = useState(null)
  const formRef = useRef(null)

  const handleEdit = (author) => {
    setEditingAuthor(author)
    setShowForm(true)
  }

  // Scroll to form when it opens
  useEffect(() => {
    if (showForm && formRef.current) {
      setTimeout(() => {
        formRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 100)
    }
  }, [showForm])

  const handleFormClose = () => {
    setShowForm(false)
    setEditingAuthor(null)
  }

  return (
    <div className="space-y-6">
      {isAdmin && (
        <div className="flex justify-end">
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-white hover:bg-gray-200
                     text-black text-sm font-medium rounded-lg transition-colors"
          >
            {showForm ? 'Otkaži' : '+ Dodaj autora'}
          </button>
        </div>
      )}

      {showForm && isAdmin && (
        <div ref={formRef}>
          <AuthorForm
            author={editingAuthor}
            onClose={handleFormClose}
          />
        </div>
      )}

      <AuthorList onEdit={isAdmin ? handleEdit : undefined} isAdmin={isAdmin} />

      <div className="pt-6 border-t border-dark-border">
        <h2 className="text-xl font-semibold text-white mb-4">Diskusija</h2>
        <DiscussionThread />
      </div>
    </div>
  )
}
