import { useState } from "react";
import { useAnalytics } from "../../hooks/useAnalytics";

export default function AuthorCard({
  author,
  showRank,
  onEdit,
  isDraggable,
  onDragStart,
  onDragOver,
  onDrop,
  isDragOver,
}) {
  const { trackEvent } = useAnalytics();
  const [isOpen, setIsOpen] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const songs = author.songs || [];

  return (
    <div
      className={`bg-dark-card rounded-lg border overflow-hidden transition-colors
                ${
                  isDragOver
                    ? "border-white bg-dark-hover"
                    : "border-dark-border"
                }`}
      draggable={isDraggable}
      onDragStart={(e) => onDragStart?.(e, author)}
      onDragOver={(e) => onDragOver?.(e, author)}
      onDrop={(e) => onDrop?.(e, author)}
    >
      <button
        onClick={() => {
          if (!isOpen) trackEvent('author_expand', { author_name: author.name, author_id: author.id })
          setIsOpen(!isOpen)
        }}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-dark-hover
                 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          {isDraggable && (
            <span className="cursor-grab text-gray-500 hover:text-gray-300">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 8h16M4 16h16"
                />
              </svg>
            </span>
          )}
          {showRank && (
            <span
              className="w-8 h-8 flex items-center justify-center bg-gray-700
                          text-white font-bold rounded-full text-sm"
            >
              {author.rank}
            </span>
          )}
          {!showRank && <span className="w-8" />}
          <span className="font-medium text-white">{author.name}</span>
        </div>

        <div className="flex items-center gap-2">
          {onEdit && (
            <div
              onClick={(e) => {
                e.stopPropagation();
                onEdit(author);
              }}
              className="p-1 text-gray-400 hover:text-white cursor-pointer"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onEdit(author);
                }
              }}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                />
              </svg>
            </div>
          )}
          <svg
            className={`w-5 h-5 text-gray-400 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-dark-border bg-dark-bg/50 p-4">
          {/* Mobile: text wraps around image using float */}
          {/* Desktop: image + bio side by side, songs below full width */}

          {/* Mobile layout with float */}
          <div className="sm:hidden">
            {author.image_url ? (
              <div className="relative w-28 h-28 float-left mr-3 mb-2">
                {imageLoading && (
                  <div className="absolute inset-0 bg-dark-bg rounded-lg flex items-center justify-center z-10">
                    <div className="w-10 h-10 border-4 border-gray-700 border-t-white rounded-full animate-spin" />
                  </div>
                )}
                <img
                  src={author.image_url}
                  alt={author.name}
                  className="w-28 h-28 object-cover rounded-lg"
                  onLoad={() => setImageLoading(false)}
                  onError={() => setImageLoading(false)}
                />
              </div>
            ) : (
              <div
                className="w-28 h-28 bg-dark-border rounded-lg float-left mr-3 mb-2
                            flex items-center justify-center"
              >
                <svg
                  className="w-10 h-10 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </div>
            )}
            {author.bio ? (
              <p className="text-gray-300 text-sm whitespace-pre-wrap">
                {author.bio}
              </p>
            ) : (
              <p className="text-gray-500 text-sm italic">Nema biografije.</p>
            )}
            <div className="clear-both" />
            {songs.length > 0 && (
              <div className="mt-4">
                <h4 className="text-sm font-medium text-gray-400 mb-2">
                  Obavezna lektira:
                </h4>
                <ul className="space-y-1">
                  {songs.map((song, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm">
                      <span className="text-gray-500">-</span>
                      {song.url ? (
                        <a
                          href={song.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-white hover:text-gray-300 hover:underline"
                          onClick={(e) => {
                            e.stopPropagation()
                            trackEvent('song_click', { author_name: author.name, song_name: song.name, song_url: song.url })
                          }}
                        >
                          {song.name}
                        </a>
                      ) : (
                        <span className="text-gray-300">{song.name}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Desktop layout */}
          <div className="hidden sm:block">
            {author.image_url ? (
              <div className="relative w-32 h-32 flex-shrink-0 float-left mr-4 mb-2">
                {imageLoading && (
                  <div className="absolute inset-0 bg-dark-bg rounded-lg flex items-center justify-center z-10">
                    <div className="w-12 h-12 border-4 border-gray-700 border-t-white rounded-full animate-spin" />
                  </div>
                )}
                <img
                  src={author.image_url}
                  alt={author.name}
                  className="w-32 h-32 object-cover rounded-lg"
                  onLoad={() => setImageLoading(false)}
                  onError={() => setImageLoading(false)}
                />
              </div>
            ) : (
              <div
                className="w-32 h-32 bg-dark-border rounded-lg flex-shrink-0 float-left mr-4 mb-2
                            flex items-center justify-center"
              >
                <svg
                  className="w-12 h-12 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </div>
            )}
            {author.bio ? (
              <p className="text-gray-300 text-sm whitespace-pre-wrap">
                {author.bio}
              </p>
            ) : (
              <p className="text-gray-500 text-sm italic">
                Nema biografije.
              </p>
            )}
            <div className="clear-both" />
            {songs.length > 0 && (
              <div className="mt-4">
                <h4 className="text-sm font-medium text-gray-400 mb-2">
                  Obavezna lektira:
                </h4>
                <ul className="space-y-1">
                  {songs.map((song, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm">
                      <span className="text-gray-500">-</span>
                      {song.url ? (
                        <a
                          href={song.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-white hover:text-gray-300 hover:underline"
                          onClick={(e) => {
                            e.stopPropagation()
                            trackEvent('song_click', { author_name: author.name, song_name: song.name, song_url: song.url })
                          }}
                        >
                          {song.name}
                        </a>
                      ) : (
                        <span className="text-gray-300">{song.name}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
