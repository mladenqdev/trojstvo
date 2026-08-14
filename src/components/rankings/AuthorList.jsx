import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { useAnalytics } from '../../hooks/useAnalytics'
import { useSupabaseSubscription } from '../../hooks/useSupabaseSubscription'
import AuthorCard from './AuthorCard'

// Matches the order of the initial fetch (rank, display_order, name)
const byRankAndOrder = (a, b) =>
  a.rank - b.rank ||
  a.display_order - b.display_order ||
  (a.name || '').localeCompare(b.name || '')

export default function AuthorList({ onEdit, isAdmin, onLoaded, onAuthorsChange }) {
  const { trackEvent } = useAnalytics()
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
      onLoaded?.()
    }

    fetchAuthors()
  }, [])

  // Share authors with the parent (e.g. for the playlist modal)
  useEffect(() => {
    onAuthorsChange?.(authors)
  }, [authors, onAuthorsChange])

  // Patch state incrementally instead of refetching the whole table.
  // During drag-and-drop this merges the same values the optimistic update
  // already applied, so the list doesn't jump.
  const handleAuthorChange = useCallback((payload) => {
    if (payload.eventType === 'INSERT') {
      setAuthors(prev => {
        if (prev.some(a => a.id === payload.new.id)) return prev
        return [...prev, payload.new].sort(byRankAndOrder)
      })
    } else if (payload.eventType === 'UPDATE') {
      setAuthors(prev =>
        prev
          .map(a => (a.id === payload.new.id ? { ...a, ...payload.new } : a))
          .sort(byRankAndOrder)
      )
    } else if (payload.eventType === 'DELETE') {
      setAuthors(prev => prev.filter(a => a.id !== payload.old.id))
    }
  }, [])

  useSupabaseSubscription('authors', {
    table: 'authors',
    onChange: handleAuthorChange,
  }, [handleAuthorChange])

  const handleDragStart = (e, author) => {
    setDraggedAuthor(author)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e, author) => {
    e.preventDefault()
    if (draggedAuthor && draggedAuthor.id !== author.id) {
      setDragOverAuthor(author)
    }
  }

  const handleDrop = async (e, targetAuthor) => {
    e.preventDefault()
    if (!draggedAuthor || draggedAuthor.id === targetAuthor.id) {
      setDraggedAuthor(null)
      setDragOverAuthor(null)
      return
    }

    trackEvent('author_reorder')
    const targetRank = targetAuthor.rank
    const sourceRank = draggedAuthor.rank

    // Get authors in the target rank (excluding the dragged author if same rank)
    const targetRankAuthors = authors
      .filter(a => a.rank === targetRank && a.id !== draggedAuthor.id)

    // Find target position
    const targetIndex = targetRankAuthors.findIndex(a => a.id === targetAuthor.id)

    // Insert dragged author at target position
    const reordered = [...targetRankAuthors]
    reordered.splice(targetIndex, 0, { ...draggedAuthor, rank: targetRank })

    // Build updates map for quick lookup
    const updatesMap = new Map()

    // Update display_order for all authors in target rank
    reordered.forEach((author, index) => {
      updatesMap.set(author.id, { rank: targetRank, display_order: index })
    })

    // If moving from different rank, also update remaining authors in source rank
    if (sourceRank !== targetRank) {
      const sourceRankAuthors = authors
        .filter(a => a.rank === sourceRank && a.id !== draggedAuthor.id)

      sourceRankAuthors.forEach((author, index) => {
        updatesMap.set(author.id, { rank: sourceRank, display_order: index })
      })
    }

    // Optimistic update - apply changes immediately
    setAuthors(prev => prev.map(author => {
      const update = updatesMap.get(author.id)
      if (update) {
        return { ...author, ...update }
      }
      return author
    }).sort((a, b) => a.rank - b.rank || a.display_order - b.display_order))

    setDraggedAuthor(null)
    setDragOverAuthor(null)

    // Update in database in parallel
    const updatePromises = Array.from(updatesMap.entries()).map(([id, update]) =>
      supabase
        .from('authors')
        .update({ rank: update.rank, display_order: update.display_order })
        .eq('id', id)
    )

    await Promise.all(updatePromises)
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
        <p className="text-gray-400">Нема аутора на листи.</p>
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
                isDraggable={isAdmin}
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
