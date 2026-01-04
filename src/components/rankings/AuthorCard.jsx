import { useState } from 'react'

export default function AuthorCard({ author, showRank, onEdit }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="bg-dark-card rounded-lg border border-dark-border overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-dark-hover
                 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          {showRank && (
            <span className="w-8 h-8 flex items-center justify-center bg-accent-primary/20
                          text-accent-primary font-bold rounded-full text-sm">
              {author.rank}
            </span>
          )}
          {!showRank && <span className="w-8" />}
          <span className="font-medium text-white">{author.name}</span>
        </div>

        <div className="flex items-center gap-2">
          {onEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEdit(author)
              }}
              className="p-1 text-gray-400 hover:text-white"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          )}
          <svg
            className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div className="px-4 py-3 border-t border-dark-border bg-dark-bg/50">
          {author.bio ? (
            <p className="text-gray-300 text-sm mb-3 whitespace-pre-wrap">{author.bio}</p>
          ) : (
            <p className="text-gray-500 text-sm mb-3 italic">Nema biografije.</p>
          )}

          {author.playlist_url && (
            <a
              href={author.playlist_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-accent-primary
                       hover:text-accent-secondary"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
              </svg>
              Best Of Playlist
            </a>
          )}
        </div>
      )}
    </div>
  )
}
