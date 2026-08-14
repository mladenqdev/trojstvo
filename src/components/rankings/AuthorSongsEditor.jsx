import { useState } from "react";
import SongItem from "./SongItem";

export default function AuthorSongsEditor({ songs, onChange }) {
  // New song form
  const [newSongName, setNewSongName] = useState("");
  const [newSongUrl, setNewSongUrl] = useState("");

  // Edit song state
  const [editingSongIndex, setEditingSongIndex] = useState(null);

  // Drag & drop state
  const [draggedSongIndex, setDraggedSongIndex] = useState(null);
  const [dragOverSongIndex, setDragOverSongIndex] = useState(null);

  const handleAddSong = (e) => {
    if (e) e.preventDefault();
    if (!newSongName.trim()) return;

    onChange([
      ...songs,
      {
        name: newSongName.trim(),
        url: newSongUrl.trim() || null,
      },
    ]);
    setNewSongName("");
    setNewSongUrl("");
  };

  const handleSongKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddSong();
    }
  };

  const handleRemoveSong = (index) => {
    onChange(songs.filter((_, i) => i !== index));
    if (editingSongIndex === index) {
      setEditingSongIndex(null);
    }
  };

  const handleEditSong = (index) => {
    setEditingSongIndex(index);
  };

  const handleSaveSongEdit = (index, newName, newUrl) => {
    const updatedSongs = [...songs];
    updatedSongs[index] = {
      name: newName.trim(),
      url: newUrl.trim() || null,
    };
    onChange(updatedSongs);
    setEditingSongIndex(null);
  };

  const handleCancelSongEdit = () => {
    setEditingSongIndex(null);
  };

  const handleSongDragStart = (index) => {
    setDraggedSongIndex(index);
  };

  const handleSongDragOver = (e, index) => {
    e.preventDefault();
    if (draggedSongIndex !== null && draggedSongIndex !== index) {
      setDragOverSongIndex(index);
    }
  };

  const handleSongDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedSongIndex === null || draggedSongIndex === targetIndex) {
      setDraggedSongIndex(null);
      setDragOverSongIndex(null);
      return;
    }

    // Reorder songs
    const reordered = [...songs];
    const [draggedSong] = reordered.splice(draggedSongIndex, 1);
    reordered.splice(targetIndex, 0, draggedSong);

    onChange(reordered);
    setDraggedSongIndex(null);
    setDragOverSongIndex(null);
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Обавезна лектира
      </label>

      {/* Existing songs */}
      {songs.length > 0 && (
        <div
          className="space-y-2 mb-3"
          onDragEnd={() => {
            setDraggedSongIndex(null);
            setDragOverSongIndex(null);
          }}
        >
          {songs.map((song, index) => (
            <SongItem
              key={index}
              song={song}
              index={index}
              isEditing={editingSongIndex === index}
              onEdit={handleEditSong}
              onSave={handleSaveSongEdit}
              onCancel={handleCancelSongEdit}
              onRemove={handleRemoveSong}
              isDraggable={songs.length > 1}
              onDragStart={handleSongDragStart}
              onDragOver={handleSongDragOver}
              onDrop={handleSongDrop}
              isDragOver={dragOverSongIndex === index}
            />
          ))}
        </div>
      )}

      {/* Add new song */}
      <div className="flex gap-2">
        <input
          type="text"
          value={newSongName}
          onChange={(e) => setNewSongName(e.target.value)}
          onKeyDown={handleSongKeyDown}
          placeholder="Назив песме"
          className="flex-1 px-3 py-2 bg-dark-bg border border-dark-border rounded-lg
                   text-white text-sm placeholder-gray-500 focus:border-gray-500 focus:outline-none"
        />
        <input
          type="url"
          value={newSongUrl}
          onChange={(e) => setNewSongUrl(e.target.value)}
          onKeyDown={handleSongKeyDown}
          placeholder="Линк (опционо)"
          className="flex-1 px-3 py-2 bg-dark-bg border border-dark-border rounded-lg
                   text-white text-sm placeholder-gray-500 focus:border-gray-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAddSong}
          disabled={!newSongName.trim()}
          className="px-3 py-2 bg-dark-border hover:bg-gray-600 text-white text-sm rounded-lg
                   transition-colors disabled:opacity-50"
        >
          +
        </button>
      </div>
      <p className="text-xs text-gray-500 mt-1">
        Притисни Enter или + да додаш песму
      </p>
    </div>
  );
}
