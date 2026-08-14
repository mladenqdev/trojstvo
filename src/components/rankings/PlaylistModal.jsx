import { useState, useEffect } from "react";
import { useAnalytics } from "../../hooks/useAnalytics";
import {
  getValidVideoIdFromUrl,
  getYouTubeAccessToken,
  createYouTubePlaylist,
} from "../../lib/youtube";

function pesmaText(count) {
  const lastTwo = count % 100;
  if (lastTwo >= 11 && lastTwo <= 19) return "песама";
  const last = count % 10;
  if (last === 1) return "песма";
  if (last >= 2 && last <= 4) return "песме";
  return "песама";
}

function ProgressBar({ current, total, fillClassName }) {
  return (
    <div className="w-full bg-dark-border rounded-full h-2">
      <div
        className={`${fillClassName} h-2 rounded-full transition-all duration-300`}
        style={{
          width: `${(current / total) * 100}%`,
        }}
      />
    </div>
  );
}

function SelectStep({
  authorsWithSongs,
  selectedAuthors,
  toggleAuthor,
  loading,
  selectAll,
  selectNone,
  error,
  selectedCount,
  totalSongs,
  onContinue,
}) {
  return (
    <>
      <div className="p-4 border-b border-dark-border flex gap-2">
        <button
          onClick={selectAll}
          disabled={loading}
          className="px-3 py-1 text-sm bg-dark-hover rounded hover:bg-gray-600
                   text-gray-300 disabled:opacity-50"
        >
          Изабери све
        </button>
        <button
          onClick={selectNone}
          disabled={loading}
          className="px-3 py-1 text-sm bg-dark-hover rounded hover:bg-gray-600
                   text-gray-300 disabled:opacity-50"
        >
          Поништи избор
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {authorsWithSongs.length === 0 ? (
          <p className="text-gray-400 text-center py-4">
            Нема аутора са YouTube линковима.
          </p>
        ) : (
          authorsWithSongs.map((author) => {
            const songCount = author.songs.filter((s) => s.url).length;
            return (
              <label
                key={author.id}
                className="flex items-center gap-3 p-2 rounded hover:bg-dark-hover cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedAuthors.has(author.id)}
                  onChange={() => toggleAuthor(author.id)}
                  disabled={loading}
                  className="w-4 h-4 rounded border-gray-600 bg-dark-bg
                           text-white focus:ring-0 focus:ring-offset-0"
                />
                <span className="text-white flex-1">{author.name}</span>
                <span className="text-gray-500 text-sm">
                  {songCount} {pesmaText(songCount)}
                </span>
              </label>
            );
          })
        )}
      </div>

      <div className="p-4 border-t border-dark-border">
        {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-400">
            {selectedCount} аутора, {totalSongs} {pesmaText(totalSongs)}
          </span>
          <button
            onClick={onContinue}
            disabled={selectedCount === 0}
            className="px-4 py-2 bg-white hover:bg-gray-200 text-black
                     font-medium rounded-lg transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Настави
          </button>
        </div>
      </div>
    </>
  );
}

function CollectingStep({ progress }) {
  return (
    <div className="p-6 space-y-4">
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-gray-400">
          <span>Учитавам песме...</span>
          <span>
            {progress.current} / {progress.total}
          </span>
        </div>
        <ProgressBar
          current={progress.current}
          total={progress.total}
          fillClassName="bg-white"
        />
      </div>
    </div>
  );
}

function ReadyStep({ videoIds, stats, error, loading, onSave, onBack }) {
  return (
    <div className="p-6 space-y-4">
      <div className="text-center text-white">
        <p className="text-2xl font-bold">{videoIds.length}</p>
        <p className="text-gray-400">
{pesmaText(videoIds.length)} спремно
        </p>
      </div>

      <div className="text-xs text-gray-500 text-center">
        Из кеша: {stats.fromCache} | API позиви: {stats.apiCalls}
        {stats.failed > 0 && ` | Неуспешно: ${stats.failed}`}
      </div>

      {error && <p className="text-red-400 text-sm text-center">{error}</p>}

      <button
        onClick={onSave}
        disabled={loading}
        className="w-full px-4 py-3 bg-red-600 hover:bg-red-700 text-white
                 rounded-lg transition-colors flex items-center justify-center gap-2
                 disabled:opacity-50"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
        </svg>
        Креирај плејлисту на YouTube
      </button>

      <button
        onClick={onBack}
        className="w-full text-sm text-gray-400 hover:text-white"
      >
        ← Назад на избор
      </button>
    </div>
  );
}

function CreatingStep({ progress }) {
  return (
    <div className="p-6 space-y-4">
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-gray-400">
          <span>Додајем песме на YouTube...</span>
          <span>
            {progress.current} / {progress.total}
          </span>
        </div>
        <ProgressBar
          current={progress.current}
          total={progress.total}
          fillClassName="bg-red-600"
        />
        {progress.added !== undefined && (
          <div className="text-xs text-gray-500 text-center">
            Додато: {progress.added} | Неуспешно: {progress.failed}
          </div>
        )}
      </div>
    </div>
  );
}

function DoneStep({ stats, playlistUrl, onClose }) {
  return (
    <div className="p-6 space-y-4">
      <div className="text-center">
        <div className="text-green-400 mb-2">
          <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-white font-medium">Плејлиста креирана!</p>
        <p className="text-sm text-gray-400">
          {stats.added} песама додато на твој YouTube налог
        </p>
      </div>

      <a
        href={playlistUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full px-4 py-3 bg-red-600 hover:bg-red-700 text-white
                 font-medium rounded-lg transition-colors text-center"
      >
        Отвори плејлисту на YouTube
      </a>

      <button
        onClick={onClose}
        className="w-full text-sm text-gray-400 hover:text-white"
      >
        Затвори
      </button>
    </div>
  );
}

export default function PlaylistModal({ authors, onClose }) {
  const { trackEvent } = useAnalytics();
  // Disable body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  const [selectedAuthors, setSelectedAuthors] = useState(
    new Set(authors.map((a) => a.id)),
  );
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState("select"); // select, collecting, ready, creating
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [videoIds, setVideoIds] = useState([]);
  const [playlistUrl, setPlaylistUrl] = useState(null);
  const [stats, setStats] = useState({ fromCache: 0, apiCalls: 0, failed: 0 });
  const [error, setError] = useState(null);

  const authorsWithSongs = authors.filter(
    (a) => a.songs && a.songs.length > 0 && a.songs.some((s) => s.url),
  );

  const toggleAuthor = (id) => {
    const newSelected = new Set(selectedAuthors);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedAuthors(newSelected);
  };

  const selectAll = () => {
    setSelectedAuthors(new Set(authorsWithSongs.map((a) => a.id)));
  };

  const selectNone = () => {
    setSelectedAuthors(new Set());
  };

  // Step 1: Collect video IDs
  const handleCollectVideos = async () => {
    setLoading(true);
    setPhase("collecting");
    setStats({ fromCache: 0, apiCalls: 0, failed: 0 });
    setError(null);

    const songUrls = [];
    for (const author of authorsWithSongs) {
      if (selectedAuthors.has(author.id)) {
        for (const song of author.songs) {
          if (song.url) {
            songUrls.push(song.url);
          }
        }
      }
    }

    setProgress({ current: 0, total: songUrls.length });

    const ids = [];
    let fromCache = 0;
    let apiCalls = 0;
    let failed = 0;

    for (let i = 0; i < songUrls.length; i++) {
      const result = await getValidVideoIdFromUrl(songUrls[i]);
      if (result.videoId) {
        ids.push(result.videoId);
        if (result.fromCache) fromCache++;
        if (result.apiCalled) apiCalls++;
      } else {
        failed++;
      }
      setProgress({ current: i + 1, total: songUrls.length });
    }

    setStats({ fromCache, apiCalls, failed });
    setVideoIds(ids);
    setLoading(false);

    if (ids.length === 0) {
      setError("Није пронађен ниједан видео.");
      setPhase("select");
      return;
    }

    setPhase("ready");
  };

  // Save to YouTube account
  const handleSaveToYouTube = async () => {
    setLoading(true);
    setError(null);

    try {
      // Token first — the phase flips to "creating" only once we can
      // actually talk to YouTube (otherwise stale collecting progress shows)
      const accessToken = await getYouTubeAccessToken();

      setPhase("creating");
      setProgress({ current: 0, total: videoIds.length, added: 0, failed: 0 });

      const selectedAuthorNames = authorsWithSongs
        .filter((a) => selectedAuthors.has(a.id))
        .map((a) => a.name)
        .slice(0, 3)
        .join(", ");

      const title =
        selectedAuthors.size <= 3
          ? `Trojstvo: ${selectedAuthorNames}`
          : `Trojstvo: ${selectedAuthorNames}...`;

      const result = await createYouTubePlaylist(
        accessToken,
        title,
        videoIds,
        (p) => setProgress(p),
      );

      setPlaylistUrl(result.playlistUrl);
      setStats((prev) => ({ ...prev, added: result.added, failedAdd: result.failed }));
      trackEvent('playlist_create', { author_count: selectedCount, song_count: videoIds.length, authors: selectedAuthorNames });
      setPhase("done");
    } catch (err) {
      console.error("YouTube OAuth error:", err);
      setError(err.message || "Грешка при креирању плејлисте");
      setPhase("ready");
    } finally {
      setLoading(false);
    }
  };

  const selectedCount = authorsWithSongs.filter((a) =>
    selectedAuthors.has(a.id),
  ).length;
  const totalSongs = authorsWithSongs
    .filter((a) => selectedAuthors.has(a.id))
    .reduce((sum, a) => sum + a.songs.filter((s) => s.url).length, 0);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 !m-0">
      <div className="bg-dark-card rounded-lg max-w-md w-full max-h-[80vh] flex flex-col">
        <div className="p-4 border-b border-dark-border flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">
            Креирај YouTube плејлисту
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white"
            disabled={loading && phase === "creating"}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {phase === "select" && (
          <SelectStep
            authorsWithSongs={authorsWithSongs}
            selectedAuthors={selectedAuthors}
            toggleAuthor={toggleAuthor}
            loading={loading}
            selectAll={selectAll}
            selectNone={selectNone}
            error={error}
            selectedCount={selectedCount}
            totalSongs={totalSongs}
            onContinue={handleCollectVideos}
          />
        )}

        {phase === "collecting" && <CollectingStep progress={progress} />}

        {phase === "ready" && (
          <ReadyStep
            videoIds={videoIds}
            stats={stats}
            error={error}
            loading={loading}
            onSave={handleSaveToYouTube}
            onBack={() => setPhase("select")}
          />
        )}

        {phase === "creating" && <CreatingStep progress={progress} />}

        {phase === "done" && (
          <DoneStep stats={stats} playlistUrl={playlistUrl} onClose={onClose} />
        )}
      </div>
    </div>
  );
}
