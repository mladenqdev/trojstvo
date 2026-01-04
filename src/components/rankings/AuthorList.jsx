import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import AuthorCard from './AuthorCard'

export default function AuthorList({ onEdit }) {
  const [authors, setAuthors] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAuthors = async () => {
      const { data, error } = await supabase
        .from('authors')
        .select('*')
        .order('rank', { ascending: true })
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
    <div className="space-y-2">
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
              />
            ))}
          </div>
        ))}
    </div>
  )
}
