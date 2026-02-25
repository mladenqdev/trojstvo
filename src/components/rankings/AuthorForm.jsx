import { useState, useEffect, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { useAnalytics } from "../../hooks/useAnalytics";

// Song item component for editing
function SongItem({ song, index, isEditing, onEdit, onSave, onCancel, onRemove, isDraggable, onDragStart, onDragOver, onDrop, isDragOver }) {
  const [editName, setEditName] = useState(song.name);
  const [editUrl, setEditUrl] = useState(song.url || "");

  if (isEditing) {
    return (
      <div className="flex items-center gap-2 bg-dark-bg rounded-lg p-2">
        <input
          type="text"
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          placeholder="Naziv pesme"
          className="flex-1 px-2 py-1 bg-dark-card border border-dark-border rounded
                   text-white text-sm focus:border-gray-500 focus:outline-none"
        />
        <input
          type="url"
          value={editUrl}
          onChange={(e) => setEditUrl(e.target.value)}
          placeholder="Link"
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
          link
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

export default function AuthorForm({ author, onClose }) {
  const { trackEvent } = useAnalytics();
  const [name, setName] = useState(author?.name || "");
  const [rank, setRank] = useState(author?.rank || 1);
  const [bio, setBio] = useState(author?.bio || "");
  const [imageUrl, setImageUrl] = useState(author?.image_url || "");
  const [songs, setSongs] = useState(author?.songs || []);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  // New song form
  const [newSongName, setNewSongName] = useState("");
  const [newSongUrl, setNewSongUrl] = useState("");
  
  // Edit song state
  const [editingSongIndex, setEditingSongIndex] = useState(null);
  
  // Drag & drop state
  const [draggedSongIndex, setDraggedSongIndex] = useState(null);
  const [dragOverSongIndex, setDragOverSongIndex] = useState(null);

  useEffect(() => {
    if (author) {
      setName(author.name);
      setRank(author.rank);
      setBio(author.bio || "");
      setImageUrl(author.image_url || "");
      setSongs(author.songs || []);
    }
  }, [author]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    const fileExt = file.name.split(".").pop();
    const fileName = `author-${Date.now()}.${fileExt}`;
    const filePath = `authors/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("photos")
      .upload(filePath, file);

    if (uploadError) {
      setError("Greška pri uploadu slike");
      setUploading(false);
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("photos").getPublicUrl(filePath);

    setImageUrl(publicUrl);
    setUploading(false);
  };

  const handleRemoveImage = async () => {
    if (!imageUrl) return;

    // Extract file path from URL
    const urlParts = imageUrl.split("/photos/");
    if (urlParts.length > 1) {
      const filePath = urlParts[1];
      await supabase.storage.from("photos").remove([filePath]);
    }

    setImageUrl("");
  };

  const handleAddSong = (e) => {
    if (e) e.preventDefault();
    if (!newSongName.trim()) return;

    setSongs([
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
    setSongs(songs.filter((_, i) => i !== index));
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
    setSongs(updatedSongs);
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

    setSongs(reordered);
    setDraggedSongIndex(null);
    setDragOverSongIndex(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Ime je obavezno");
      return;
    }

    setLoading(true);

    const data = {
      name: name.trim(),
      rank: Number(rank),
      bio: bio.trim() || null,
      image_url: imageUrl || null,
      songs: songs,
    };

    let result;
    if (author) {
      result = await supabase.from("authors").update(data).eq("id", author.id);
    } else {
      result = await supabase.from("authors").insert(data);
    }

    if (result.error) {
      setError("Greška pri čuvanju");
    } else {
      trackEvent(author ? 'author_edit' : 'author_create', { author_name: name.trim(), ...(author ? { author_id: author.id } : {}) });
      onClose();
    }

    setLoading(false);
  };

  const handleDelete = async () => {
    if (!author) return;
    if (!confirm("Da li si siguran/na da želiš da obrišeš ovog autora?"))
      return;

    setLoading(true);
    await supabase.from("authors").delete().eq("id", author.id);
    setLoading(false);
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-dark-card rounded-lg border border-dark-border p-4"
    >
      <h3 className="font-semibold text-white mb-4">
        {author ? "Uredi autora" : "Dodaj autora"}
      </h3>

      <div className="space-y-4">
        {/* Image upload */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Slika autora
          </label>
          <div className="flex items-start gap-4">
            {imageUrl ? (
              <div className="relative">
                <img
                  src={imageUrl}
                  alt="Author"
                  className="w-24 h-24 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-accent-danger rounded-full
                           flex items-center justify-center text-white text-xs"
                >
                  ×
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-24 h-24 bg-dark-bg border border-dark-border border-dashed rounded-lg
                         flex items-center justify-center cursor-pointer hover:border-gray-500 transition-colors"
              >
                {uploading ? (
                  <span className="text-gray-500 text-xs">...</span>
                ) : (
                  <svg
                    className="w-8 h-8 text-gray-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                )}
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Ime autora
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                       text-white text-base focus:border-gray-500 focus:outline-none"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Rang
            </label>
            <input
              type="number"
              min="1"
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                       text-white text-base focus:border-gray-500 focus:outline-none"
              disabled={loading}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Biografija (opciono)
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            placeholder="Kratki tekst o autoru..."
            className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                     text-white text-base placeholder-gray-500 focus:border-gray-500 focus:outline-none resize-none"
            disabled={loading}
          />
        </div>

        {/* Songs section */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Obavezna lektira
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
              placeholder="Naziv pesme"
              className="flex-1 px-3 py-2 bg-dark-bg border border-dark-border rounded-lg
                       text-white text-sm placeholder-gray-500 focus:border-gray-500 focus:outline-none"
            />
            <input
              type="url"
              value={newSongUrl}
              onChange={(e) => setNewSongUrl(e.target.value)}
              onKeyDown={handleSongKeyDown}
              placeholder="Link (opciono)"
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
            Pritisni Enter ili + da dodaš pesmu
          </p>
        </div>

        {error && <p className="text-accent-danger text-sm">{error}</p>}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-2 bg-white hover:bg-gray-200
                     text-black font-medium rounded-lg transition-colors
                     disabled:opacity-50"
          >
            {loading ? "Čuvam..." : "Sačuvaj"}
          </button>

          {author && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-4 py-2 bg-accent-danger/20 hover:bg-accent-danger/30
                       text-accent-danger rounded-lg transition-colors disabled:opacity-50"
            >
              Obriši
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
          >
            Otkaži
          </button>
        </div>
      </div>
    </form>
  );
}
