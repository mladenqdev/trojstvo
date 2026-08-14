import { useState } from "react";

// Song item component for editing
export default function SongItem({ song, index, isEditing, onEdit, onSave, onCancel, onRemove, isDraggable, onDragStart, onDragOver, onDrop, isDragOver }) {
  const [editName, setEditName] = useState(song.name);
  const [editUrl, setEditUrl] = useState(song.url || "");

  if (isEditing) {
    return (
      <div className="flex items-center gap-2 bg-dark-bg rounded-lg p-2">
        <input
          type="text"
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          placeholder="Назив песме"
          className="flex-1 px-2 py-1 bg-dark-card border border-dark-border rounded
                   text-white text-sm focus:border-gray-500 focus:outline-none"
        />
        <input
          type="url"
          value={editUrl}
          onChange={(e) => setEditUrl(e.target.value)}
          placeholder="Линк"
          className="flex-1 px-2 py-1 bg-dark-card border border-dark-border rounded
                   text-white text-sm focus:border-gray-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => onSave(index, editName, editUrl)}
          className="text-green-400 hover:text-green-300"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-gray-400 hover:text-white"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-2 bg-dark-bg rounded-lg p-2 transition-colors ${
        isDragOver ? 'bg-dark-hover border border-white' : ''
      }`}
      draggable={isDraggable}
      onDragStart={() => onDragStart?.(index)}
      onDragOver={(e) => onDragOver?.(e, index)}
      onDrop={(e) => onDrop?.(e, index)}
    >
      {isDraggable && (
        <span className="cursor-grab text-gray-500 hover:text-gray-300">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
          </svg>
        </span>
      )}
      <span className="flex-1 text-sm text-white truncate">
        {song.name}
      </span>
      {song.url && (
        <a
          href={song.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-gray-400 hover:text-white"
        >
          линк
        </a>
      )}
      <button
        type="button"
        onClick={() => onEdit(index)}
        className="text-gray-400 hover:text-white"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
          />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => onRemove(index)}
        className="text-gray-400 hover:text-accent-danger"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}
