import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { useAnalytics } from "../../hooks/useAnalytics";
import AuthorImageUpload from "./AuthorImageUpload";
import AuthorSongsEditor from "./AuthorSongsEditor";

export default function AuthorForm({ author, onClose }) {
  const { trackEvent } = useAnalytics();
  const [name, setName] = useState(author?.name || "");
  const [rank, setRank] = useState(author?.rank || 1);
  const [bio, setBio] = useState(author?.bio || "");
  const [imageUrl, setImageUrl] = useState(author?.image_url || "");
  const [songs, setSongs] = useState(author?.songs || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (author) {
      setName(author.name);
      setRank(author.rank);
      setBio(author.bio || "");
      setImageUrl(author.image_url || "");
      setSongs(author.songs || []);
    }
  }, [author]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Име је обавезно");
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
      setError("Грешка при чувању");
    } else {
      trackEvent(author ? 'author_edit' : 'author_create', { author_name: name.trim(), ...(author ? { author_id: author.id } : {}) });
      onClose();
    }

    setLoading(false);
  };

  const handleDelete = async () => {
    if (!author) return;
    if (!confirm("Да ли си сигуран/на да желиш да обришеш овог аутора?"))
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
        {author ? "Уреди аутора" : "Додај аутора"}
      </h3>

      <div className="space-y-4">
        {/* Image upload */}
        <AuthorImageUpload
          imageUrl={imageUrl}
          onChange={setImageUrl}
          onError={setError}
        />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Име аутора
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
              Ранг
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
            Биографија (опционо)
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            placeholder="Кратки текст о аутору..."
            className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                     text-white text-base placeholder-gray-500 focus:border-gray-500 focus:outline-none resize-none"
            disabled={loading}
          />
        </div>

        {/* Songs section */}
        <AuthorSongsEditor songs={songs} onChange={setSongs} />

        {error && <p className="text-accent-danger text-sm">{error}</p>}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-2 bg-white hover:bg-gray-200
                     text-black font-medium rounded-lg transition-colors
                     disabled:opacity-50"
          >
            {loading ? "Чувам..." : "Сачувај"}
          </button>

          {author && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-4 py-2 bg-accent-danger/20 hover:bg-accent-danger/30
                       text-accent-danger rounded-lg transition-colors disabled:opacity-50"
            >
              Обриши
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
          >
            Откажи
          </button>
        </div>
      </div>
    </form>
  );
}
