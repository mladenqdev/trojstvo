import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import AuthorCard from './AuthorCard'

export default function AuthorList({ onEdit, isAdmin }) {
  const [authors, setAuthors] = useState([])
  const [loading, setLoading] = useState(true)
  const [draggedAuthor, setDraggedAuthor] = useState(null)
  const [dragOverAuthor, setDragOverAuthor] = useState(null)

  useEffect(() => {
    const fetchAuthors = async () => {
      const { data, error } = await supabase
        .from('authors')
        .select('*')
        .order('rank', { ascending: true })
        .order('display_order', { ascending: true })
        .order('name', { ascending: true })

      if (!error) {
        setAuthors(data || [])
      }
      setLoading(false)
    }

    fetchAuthors()

    // Subscribe to changes
    const channel = supabase
      .channel('authors')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'authors',
        },
        () => {
          fetchAuthors()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const handleDragStart = (e, author) => {
    setDraggedAuthor(author)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e, author) => {
    e.preventDefault()
    if (draggedAuthor && draggedAuthor.id !== author.id && draggedAuthor.rank === author.rank) {
      setDragOverAuthor(author)
    }
  }

  const handleDrop = async (e, targetAuthor) => {
    e.preventDefault()
    if (!draggedAuthor || draggedAuthor.id === targetAuthor.id || draggedAuthor.rank !== targetAuthor.rank) {
      setDraggedAuthor(null)
      setDragOverAuthor(null)
      return
    }

    // Get authors in the same rank
    const sameRankAuthors = authors.filter(a => a.rank === draggedAuthor.rank)
    const draggedIndex = sameRankAuthors.findIndex(a => a.id === draggedAuthor.id)
    const targetIndex = sameRankAuthors.findIndex(a => a.id === targetAuthor.id)

    // Reorder
    const reordered = [...sameRankAuthors]
    reordered.splice(draggedIndex, 1)
    reordered.splice(targetIndex, 0, draggedAuthor)

    // Update display_order for all authors in this rank
    const updates = reordered.map((author, index) => ({
      id: author.id,
      display_order: index,
    }))

    // Update in database
    for (const update of updates) {
      await supabase
        .from('authors')
        .update({ display_order: update.display_order })
        .eq('id', update.id)
    }

    setDraggedAuthor(null)
    setDragOverAuthor(null)
  }

  // Group authors by rank
  const groupedByRank = authors.reduce((acc, author) => {
    if (!acc[author.rank]) {
      acc[author.rank] = []
    }
    acc[author.rank].push(author)
    return acc
  }, {})

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="bg-dark-card rounded-lg p-4 animate-pulse">
            <div className="h-6 bg-dark-border rounded w-1/3" />
          </div>
        ))}
      </div>
    )
  }

  if (authors.length === 0) {
    return (
      <div className="bg-dark-card rounded-lg p-8 text-center">
        <p className="text-gray-400">Nema autora na listi.</p>
      </div>
    )
  }

  return (
    <div
      className="space-y-2"
      onDragEnd={() => {
        setDraggedAuthor(null)
        setDragOverAuthor(null)
      }}
    >
      {Object.entries(groupedByRank)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([rank, rankAuthors]) => (
          <div key={rank} className="space-y-2">
            {rankAuthors.map((author, index) => (
              <AuthorCard
                key={author.id}
                author={author}
                showRank={index === 0}
                onEdit={onEdit}
                isDraggable={isAdmin && rankAuthors.length > 1}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                isDragOver={dragOverAuthor?.id === author.id}
              />
            ))}
          </div>
        ))}
    </div>
  )
}
